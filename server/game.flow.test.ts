import { describe, expect, it, vi } from "vitest";
import { assignRound, visibleState } from "./routers";
import type { GameState } from "@shared/types";

function baseState(): GameState {
  return {
    code: "ABC123",
    hostPlayerId: "p1",
    status: "lobby",
    players: [
      { id: "p1", nickname: "甲", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
      { id: "p2", nickname: "乙", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
      { id: "p3", nickname: "丙", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
      { id: "p4", nickname: "丁", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
    ],
    totalRounds: 3,
    answerSeconds: 15,
    currentRound: 1,
  };
}

describe("game flow primitives", () => {
  it("每回合只分配一位想想、一位老實人，其餘為幹話王", () => {
    const state = baseState();
    assignRound(state);
    expect(state.status).toBe("answer_reveal");
    expect(state.card?.answer).toBeTruthy();
    expect(state.players.filter(p => p.role === "thinker")).toHaveLength(1);
    expect(state.players.filter(p => p.role === "honest")).toHaveLength(1);
    expect(state.players.filter(p => p.role === "bluffer")).toHaveLength(2);
    expect(state.answerHiddenAt).toBeGreaterThan(Date.now());
  });

  it("答案只會在倒數期間提供給老實人", () => {
    vi.useFakeTimers();
    const state = baseState();
    assignRound(state);
    const honest = state.players.find(p => p.role === "honest")!;
    const thinker = state.players.find(p => p.role === "thinker")!;
    expect(visibleState(state, honest.id).card?.answer).toBeTruthy();
    expect(visibleState(state, thinker.id).card?.answer).toBeUndefined();
    vi.setSystemTime((state.answerHiddenAt ?? Date.now()) + 1);
    state.status = "guessing";
    expect(visibleState(state, honest.id).card?.answer).toBeUndefined();
    vi.useRealTimers();
  });

  it("非結果階段不洩漏其他玩家角色，結果階段才全部揭曉", () => {
    const state = baseState();
    assignRound(state);
    const viewer = state.players[0];
    expect(visibleState(state, viewer.id).players.filter(p => p.role).length).toBe(1);
    state.status = "result";
    expect(visibleState(state, viewer.id).players.every(p => p.role)).toBe(true);
  });
});


describe("cold card deck and multi-round rules", () => {
  it("每張題卡都有長版答案與一個真實方向及兩個混淆方向", async () => {
    const { CARD_DECK } = await import("@shared/cards");
    expect(CARD_DECK).toHaveLength(700);
    expect(new Set(CARD_DECK.map(card => card.term)).size).toBe(700);
    for (const card of CARD_DECK) {
      expect(card.term.length).toBeGreaterThan(1);
      expect(card.answer.length).toBeGreaterThanOrEqual(30);
      expect(card.answer).not.toContain("是「");
      expect(card.answer).not.toContain("領域中的專門詞語或文化概念");
      expect(card.rarityNote).not.toContain("一般玩家通常不會在日常對話中遇到");
      expect(card.tags).toHaveLength(3);
      expect(new Set(card.tags).size).toBe(3);
      expect(card.tags).toContain(card.primaryTag);
      expect(card.tags[0]).toBe(card.primaryTag);
      expect(card.tags[1]).not.toBe("日常誤解");
      expect(card.tags[2]).not.toBe("冷門知識");
      expect(card.tagIntent).toHaveLength(3);
      expect(card.tagIntent[0]).toContain("真實");
      expect(card.tagIntent[1]).toContain("混淆");
      expect(card.tagIntent[2]).toContain("混淆");
      expect(card.rarityNote.length).toBeGreaterThan(10);
    }
  });

  it("每次重新分配回合都會重新計算角色", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    try {
      const state = baseState();
      assignRound(state);
      const first = state.players.map(player => `${player.id}:${player.role}`).join("|");
      state.players.reverse();
      assignRound(state);
      const second = state.players.map(player => `${player.id}:${player.role}`).join("|");
      expect(first).not.toBe(second);
    } finally {
      random.mockRestore();
    }
  });
});
