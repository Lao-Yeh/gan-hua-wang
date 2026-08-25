import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameState } from "@shared/types";

const rooms = new Map<string, GameState>();
vi.mock("./db", () => ({
  createGameRoom: vi.fn(async (state: GameState) => { if (rooms.has(state.code)) throw new Error("duplicate"); rooms.set(state.code, structuredClone(state)); return state; }),
  getGameRoom: vi.fn(async (code: string) => rooms.get(code) ? structuredClone(rooms.get(code)) : undefined),
  updateGameRoom: vi.fn(async (state: GameState) => { rooms.set(state.code, structuredClone(state)); return state; }),
}));

const { appRouter } = await import("./routers");

function caller() {
  return appRouter.createCaller({ user: undefined, req: {} as never, res: {} as never });
}
function baseContext() { return caller(); }

beforeEach(() => rooms.clear());

describe("game router flow", () => {
  it("建立與加入房間後可以準備並開始遊戲", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "player-one", nickname: "甲" });
    const second = await api.game.joinRoom({ code: created.state.code, playerId: "player-two", nickname: "乙" });
    const third = await api.game.joinRoom({ code: created.state.code, playerId: "player-three", nickname: "丙" });
    const tokens = [created.token, second.token, third.token];
    await api.game.setReady({ code: created.state.code, playerId: "player-one", token: tokens[0], ready: true });
    await api.game.setReady({ code: created.state.code, playerId: "player-two", token: tokens[1], ready: true });
    await api.game.setReady({ code: created.state.code, playerId: "player-three", token: tokens[2], ready: true });
    const started = await api.game.startGame({ code: created.state.code, playerId: "player-one", token: tokens[0] });
    expect(started.status).toBe("answer_reveal");
    expect(started.players.filter(player => player.role).length).toBe(1);
  });

  it("猜測後會進入結果，最後一回合可進入 finished", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "player-one", nickname: "甲" });
    const configured = await api.game.updateSettings({ code: created.state.code, playerId: "player-one", token: created.token, totalRounds: 1, answerSeconds: 5 });
    expect(configured.totalRounds).toBe(1);
    expect(configured.answerSeconds).toBe(5);
    expect(rooms.get(created.state.code)?.totalRounds).toBe(1);
    expect(rooms.get(created.state.code)?.answerSeconds).toBe(5);
    const joined = await api.game.joinRoom({ code: created.state.code, playerId: "player-two", nickname: "乙" });
    const third = await api.game.joinRoom({ code: created.state.code, playerId: "player-three", nickname: "丙" });
    const room = rooms.get(created.state.code)!;
    room.players.forEach(player => { player.ready = true; });
    rooms.set(created.state.code, room);
    await api.game.startGame({ code: created.state.code, playerId: "player-one", token: created.token });
    const latest = rooms.get(created.state.code)!;
    latest.status = "guessing";
    latest.answerHiddenAt = Date.now() - 1;
    rooms.set(created.state.code, latest);
    const thinker = latest.players.find(player => player.role === "thinker")!;
    const target = latest.players.find(player => player.id !== thinker.id)!;
    const thinkerToken = thinker.id === "player-one" ? created.token : thinker.id === "player-two" ? joined.token : third.token;
    const result = await api.game.submitGuess({ code: created.state.code, playerId: thinker.id, token: thinkerToken, targetPlayerId: target.id });
    expect(result.status).toBe("result");
    const final = await api.game.nextRound({ code: created.state.code, playerId: "player-one", token: created.token });
    expect(final.status).toBe("finished");
  });

  it("有效重連憑證可以恢復原席位，錯誤憑證會被拒絕", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "player-one", nickname: "甲" });
    const reconnected = await api.game.reconnectRoom({ code: created.state.code, playerId: "player-one", token: created.token });
    expect(reconnected.state.players.find(player => player.id === "player-one")?.connected).toBe(true);
    await api.game.heartbeat({ code: created.state.code, playerId: "player-one", token: created.token });
    expect(rooms.get(created.state.code)?.players.find(player => player.id === "player-one")?.connected).toBe(true);
    await expect(api.game.reconnectRoom({ code: created.state.code, playerId: "player-two", token: created.token })).rejects.toThrow("重連憑證無效");
  });
});

  it("正式房間少於 3 位玩家時不能開始遊戲", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "small-room", nickname: "一人" });
    await api.game.setReady({ code: created.state.code, playerId: "small-room", token: created.token, ready: true });
    await expect(api.game.startGame({ code: created.state.code, playerId: "small-room", token: created.token })).rejects.toThrow("至少需要 3 位玩家");
  });

  it("nextRound 從 result 進入下一回合並重新分配角色", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "rotation-host", nickname: "輪替測試" });
    const guest = await api.game.joinRoom({ code: created.state.code, playerId: "rotation-guest", nickname: "第二位" });
    await api.game.joinRoom({ code: created.state.code, playerId: "rotation-third", nickname: "第三位" });
    const lobby = rooms.get(created.state.code)!;
    lobby.players.forEach(player => { player.ready = true; });
    rooms.set(created.state.code, lobby);
    await api.game.startGame({ code: created.state.code, playerId: "rotation-host", token: created.token });
    const room = rooms.get(created.state.code)!;
    room.status = "result";
    room.result = { correct: true, thinkerId: "rotation-host", honestId: room.players[1].id, guessedPlayerId: room.players[1].id, points: {} };
    rooms.set(created.state.code, room);
    const next = await api.game.nextRound({ code: created.state.code, playerId: "rotation-host", token: created.token });
    expect(next.currentRound).toBe(2);
    expect(next.status).toBe("answer_reveal");
    const nextRaw = rooms.get(created.state.code)!;
    expect(nextRaw.players.filter(player => player.role === "thinker")).toHaveLength(1);
    expect(nextRaw.players.filter(player => player.role === "honest")).toHaveLength(1);
    expect(nextRaw.answerHiddenAt).toBeGreaterThan(Date.now());
  });


describe("game.endGame", () => {
  it("房主可以在遊戲開始後結束房間並顯示目前排名", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "end-host", nickname: "房主" });
    await api.game.joinRoom({ code: created.state.code, playerId: "end-guest", nickname: "訪客" });
    await api.game.joinRoom({ code: created.state.code, playerId: "end-third", nickname: "第三人" });
    const room = rooms.get(created.state.code)!;
    room.players.forEach(player => { player.ready = true; });
    rooms.set(created.state.code, room);
    await api.game.startGame({ code: created.state.code, playerId: "end-host", token: created.token });
    const ended = await api.game.endGame({ code: created.state.code, playerId: "end-host", token: created.token });
    expect(ended.status).toBe("ended");
    expect(ended.players).toHaveLength(3);
    expect(ended.card?.answer).toBeDefined();
    expect(rooms.get(created.state.code)?.status).toBe("ended");
  });

  it("大廳不能誤觸發結束遊戲", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "end-host-2", nickname: "房主" });
    await expect(api.game.endGame({ code: created.state.code, playerId: "end-host-2", token: created.token })).rejects.toThrow("目前沒有進行中的遊戲");
  });
});


describe("game.endGame authorization", () => {
  it("非房主使用自己的有效憑證仍會被拒絕", async () => {
    const api = baseContext();
    const created = await api.game.createRoom({ playerId: "auth-host", nickname: "房主" });
    const guest = await api.game.joinRoom({ code: created.state.code, playerId: "auth-guest", nickname: "訪客" });
    await api.game.joinRoom({ code: created.state.code, playerId: "auth-third", nickname: "第三人" });
    const room = rooms.get(created.state.code)!;
    room.players.forEach(player => { player.ready = true; });
    rooms.set(created.state.code, room);
    await api.game.startGame({ code: created.state.code, playerId: "auth-host", token: created.token });
    await expect(api.game.endGame({ code: created.state.code, playerId: "auth-guest", token: guest.token })).rejects.toThrow("只有房主可以結束遊戲");
  });
});
