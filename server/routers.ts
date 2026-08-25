import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import { SignJWT, jwtVerify } from "jose";
import { publicProcedure, router } from "./_core/trpc";
import { createGameRoom, getGameRoom, updateGameRoom } from "./db";
import { CARD_DECK } from "@shared/cards";
import type { GameState, PlayerState, PublicGameState, Role } from "@shared/types";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";

const playerIdSchema = z.string().min(8).max(32);
const codeSchema = z.string().regex(/^[A-Z0-9]{6}$/);
const nicknameSchema = z.string().trim().min(1).max(16);
const tokenSchema = z.string().min(20);
const jwtKey = new TextEncoder().encode(process.env.JWT_SECRET ?? "development-reconnect-secret");

async function issueReconnectToken(code: string, playerId: string) {
  return new SignJWT({ roomCode: code }).setProtectedHeader({ alg: "HS256" }).setSubject(playerId).setIssuedAt().setExpirationTime("30d").sign(jwtKey);
}

async function verifyReconnectToken(token: string, code: string, playerId: string) {
  try {
    const verified = await jwtVerify(token, jwtKey);
    if (verified.payload.sub !== playerId || verified.payload.roomCode !== code) throw new Error("invalid");
  } catch {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "重連憑證無效，請重新加入房間" });
  }
}

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function makePlayer(id: string, nickname: string): PlayerState {
  return { id, nickname, ready: false, connected: true, score: 0, lastSeenAt: Date.now() };
}

function roleLabel(role?: Role) {
  return role === "thinker" ? "想想" : role === "honest" ? "老實人" : role === "bluffer" ? "幹話王" : undefined;
}

export function visibleState(state: GameState, viewerId: string): PublicGameState {
  const revealAll = state.status === "result" || state.status === "finished" || state.status === "ended";
  const viewer = state.players.find(player => player.id === viewerId);
  const answerVisible = viewer?.role === "honest" && state.status === "answer_reveal" && Date.now() < (state.answerHiddenAt ?? 0);
  return {
    ...state,
    players: state.players.map(player => ({
      ...player,
      role: revealAll || player.id === viewerId ? player.role : undefined,
    })),
    card: state.card ? { ...state.card, answer: revealAll || answerVisible ? state.card.answer : undefined } : undefined,
    result: revealAll ? state.result : undefined,
  };
}

async function loadFreshRoom(code: string) {
  const state = await getGameRoom(code);
  if (!state) throw new TRPCError({ code: "NOT_FOUND", message: "找不到這個房間" });
  let changed = false;
  const now = Date.now();
  state.players = state.players.map(player => {
    if (player.connected && now - player.lastSeenAt > 15000) {
      changed = true;
      return { ...player, connected: false };
    }
    return player;
  });
  if (state.status === "answer_reveal" && state.answerHiddenAt && now >= state.answerHiddenAt) {
    state.status = "guessing";
    changed = true;
  }
  if (changed) await updateGameRoom(state);
  return state;
}

function requirePlayer(state: GameState, playerId: string) {
  const player = state.players.find(item => item.id === playerId);
  if (!player) throw new TRPCError({ code: "FORBIDDEN", message: "你不在這個房間裡" });
  return player;
}

export function calculatePoints(players: PlayerState[], thinkerId: string, honestId: string, guessedPlayerId: string) {
  const correct = guessedPlayerId === honestId;
  return Object.fromEntries(players.map(player => [player.id, correct && (player.id === thinkerId || player.id === honestId) ? 1 : !correct && player.id === guessedPlayerId ? 1 : 0]));
}

export function assignRound(state: GameState) {
  const shuffled = [...state.players].sort(() => Math.random() - 0.5);
  const thinkerId = shuffled[0].id;
  const honestId = shuffled[1].id;
  state.players = state.players.map(player => ({
    ...player,
    role: player.id === thinkerId ? "thinker" : player.id === honestId ? "honest" : "bluffer",
  }));
  state.card = CARD_DECK[Math.floor(Math.random() * CARD_DECK.length)];
  state.status = "answer_reveal";
  state.roundStartedAt = Date.now();
  state.answerHiddenAt = Date.now() + state.answerSeconds * 1000;
  state.guessedPlayerId = undefined;
  state.result = undefined;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  game: router({
    createRoom: publicProcedure.input(z.object({ playerId: playerIdSchema, nickname: nicknameSchema })).mutation(async ({ input }) => {
      let code = makeCode();
      for (let attempts = 0; attempts < 5; attempts++) {
        try {
          const state: GameState = { code, hostPlayerId: input.playerId, status: "lobby", players: [makePlayer(input.playerId, input.nickname)], totalRounds: 3, answerSeconds: 15, currentRound: 0 };
          const savedState = await createGameRoom(state);
          return { state: savedState, playerId: input.playerId, token: await issueReconnectToken(code, input.playerId) };
        } catch {
          code = makeCode();
        }
      }
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "建立房間失敗，請再試一次" });
    }),
    updateSettings: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema, totalRounds: z.union([z.literal(1), z.literal(3), z.literal(5)]), answerSeconds: z.number().int().min(5).max(120) })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.hostPlayerId !== input.playerId || state.status !== "lobby") throw new TRPCError({ code: "FORBIDDEN", message: "只有大廳中的房主可以修改設定" });
      state.totalRounds = input.totalRounds;
      state.answerSeconds = input.answerSeconds;
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
    joinRoom: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, nickname: nicknameSchema })).mutation(async ({ input }) => {
      const state = await loadFreshRoom(input.code);
      if (state.status !== "lobby") throw new TRPCError({ code: "BAD_REQUEST", message: "遊戲已開始，暫時不能加入" });
      if (state.players.length >= 9) throw new TRPCError({ code: "BAD_REQUEST", message: "房間已達 9 人上限" });
      if (state.players.some(player => player.nickname === input.nickname)) throw new TRPCError({ code: "CONFLICT", message: "這個暱稱已被使用" });
      state.players.push(makePlayer(input.playerId, input.nickname));
      await updateGameRoom(state);
      return { state, playerId: input.playerId, token: await issueReconnectToken(input.code, input.playerId) };
    }),
    reconnectRoom: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      const player = requirePlayer(state, input.playerId);
      player.connected = true;
      player.lastSeenAt = Date.now();
      await updateGameRoom(state);
      return { state: visibleState(state, input.playerId), token: await issueReconnectToken(input.code, input.playerId) };
    }),
    getRoom: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).query(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      return visibleState(state, input.playerId);
    }),
    heartbeat: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      const player = requirePlayer(state, input.playerId);
      player.connected = true;
      player.lastSeenAt = Date.now();
      await updateGameRoom(state);
      return { ok: true };
    }),
    setReady: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema, ready: z.boolean() })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.status !== "lobby") throw new TRPCError({ code: "BAD_REQUEST", message: "目前不是準備階段" });
      const player = requirePlayer(state, input.playerId);
      player.ready = input.ready;
      player.connected = true;
      player.lastSeenAt = Date.now();
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
    startGame: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.hostPlayerId !== input.playerId) throw new TRPCError({ code: "FORBIDDEN", message: "只有房主可以開始遊戲" });
      if (state.players.length < 3) throw new TRPCError({ code: "BAD_REQUEST", message: "至少需要 3 位玩家" });
      if (state.players.some(player => !player.ready)) throw new TRPCError({ code: "BAD_REQUEST", message: "請等待所有玩家準備完成" });
      state.currentRound = 1;
      assignRound(state);
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
    submitGuess: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema, targetPlayerId: playerIdSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.status !== "guessing") throw new TRPCError({ code: "BAD_REQUEST", message: "現在還不能猜測" });
      const thinker = requirePlayer(state, input.playerId);
      if (thinker.role !== "thinker") throw new TRPCError({ code: "FORBIDDEN", message: "只有想想可以猜測" });
      const target = requirePlayer(state, input.targetPlayerId);
      if (target.id === thinker.id) throw new TRPCError({ code: "BAD_REQUEST", message: "不能選擇自己" });
      const honest = state.players.find(player => player.role === "honest");
      if (!honest) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "角色資料異常" });
      const correct = target.role === "honest";
      if (correct) {
        thinker.score += 1;
        honest.score += 1;
      } else target.score += 1;
      state.guessedPlayerId = target.id;
      state.result = { correct, thinkerId: thinker.id, honestId: honest.id, guessedPlayerId: target.id, points: calculatePoints(state.players, thinker.id, honest.id, target.id) };
      state.status = "result";
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
    endGame: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.hostPlayerId !== input.playerId) throw new TRPCError({ code: "FORBIDDEN", message: "只有房主可以結束遊戲" });
      if (state.status === "lobby" || state.status === "finished" || state.status === "ended") throw new TRPCError({ code: "BAD_REQUEST", message: "目前沒有進行中的遊戲" });
      state.status = "ended";
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
    nextRound: publicProcedure.input(z.object({ code: codeSchema, playerId: playerIdSchema, token: tokenSchema })).mutation(async ({ input }) => {
      await verifyReconnectToken(input.token, input.code, input.playerId);
      const state = await loadFreshRoom(input.code);
      if (state.hostPlayerId !== input.playerId) throw new TRPCError({ code: "FORBIDDEN", message: "只有房主可以開始下一回合" });
      if (state.status !== "result") throw new TRPCError({ code: "BAD_REQUEST", message: "目前還不能開始下一回合" });
      if (state.currentRound >= state.totalRounds) {
        state.status = "finished";
      } else {
        state.currentRound += 1;
        assignRound(state);
      }
      await updateGameRoom(state);
      return visibleState(state, input.playerId);
    }),
  }),
});

export type AppRouter = typeof appRouter;
