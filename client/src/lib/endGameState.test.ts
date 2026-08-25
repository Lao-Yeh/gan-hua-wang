import { describe, expect, it } from "vitest";
import { cancelEndGame, confirmEndGame } from "./endGameState";

describe("end game dialog state", () => {
  it("取消不會送出結束遊戲 mutation", () => {
    expect(cancelEndGame({ open: true, submitted: false })).toEqual({ open: false, submitted: false });
  });

  it("確認才會標記為已送出", () => {
    expect(confirmEndGame({ open: true, submitted: false })).toEqual({ open: false, submitted: true });
  });
});
