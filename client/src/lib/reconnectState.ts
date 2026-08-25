export type ReconnectFeedback = "idle" | "reconnecting" | "success";

export function getReconnectFeedback(input: { isReconnecting: boolean; reconnectSucceeded: boolean }): ReconnectFeedback {
  if (input.reconnectSucceeded) return "success";
  if (input.isReconnecting) return "reconnecting";
  return "idle";
}
