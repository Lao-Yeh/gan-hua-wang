import { describe, expect, it } from "vitest";
import { getReconnectFeedback } from "./reconnectState";

describe("getReconnectFeedback", () => {
  it("建立或加入房間時維持 idle，不會顯示重連成功", () => {
    expect(getReconnectFeedback({ isReconnecting: false, reconnectSucceeded: false })).toBe("idle");
  });
  it("恢復連線期間顯示 reconnecting", () => {
    expect(getReconnectFeedback({ isReconnecting: true, reconnectSucceeded: false })).toBe("reconnecting");
  });
  it("只有 reconnect 成功後顯示 success", () => {
    expect(getReconnectFeedback({ isReconnecting: true, reconnectSucceeded: true })).toBe("success");
  });
});
