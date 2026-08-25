import { describe, expect, it } from "vitest";
import { getLobbySettingsModel } from "./lobbySettings";

describe("getLobbySettingsModel", () => {
  it("房主進入大廳時顯示可操作的 1/3/5 回合與秒數", () => {
    expect(getLobbySettingsModel({ isHost: true, totalRounds: 3, answerSeconds: 15 })).toEqual({ visible: true, editable: true, rounds: [1, 3, 5], selectedRound: 3, answerSeconds: 15 });
  });
  it("非房主不顯示可操作設定", () => {
    expect(getLobbySettingsModel({ isHost: false, totalRounds: 5, answerSeconds: 30 })).toMatchObject({ visible: false, editable: false, selectedRound: 5, answerSeconds: 30 });
  });
});
