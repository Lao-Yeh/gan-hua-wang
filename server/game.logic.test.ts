import { describe, expect, it } from "vitest";
import { calculatePoints } from "./routers";
import type { PlayerState } from "@shared/types";

const players: PlayerState[] = [
  { id: "thinker", nickname: "想想", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
  { id: "honest", nickname: "老實人", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
  { id: "bluffer", nickname: "幹話王", ready: true, connected: true, score: 0, lastSeenAt: Date.now() },
];

describe("calculatePoints", () => {
  it("猜中老實人時，想想與老實人各得一分", () => {
    expect(calculatePoints(players, "thinker", "honest", "honest")).toEqual({ thinker: 1, honest: 1, bluffer: 0 });
  });

  it("猜錯時，被選中的幹話王得到一分", () => {
    expect(calculatePoints(players, "thinker", "honest", "bluffer")).toEqual({ thinker: 0, honest: 0, bluffer: 1 });
  });
});
