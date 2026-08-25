// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";

const mocks = vi.hoisted(() => {
  const room = {
    code: "ABC234",
    hostPlayerId: "player-test-123",
    status: "lobby" as const,
    players: [
      { id: "player-test-123", nickname: "房主", ready: false, connected: true, score: 0, lastSeenAt: 1 },
      { id: "player-two-123", nickname: "訪客", ready: false, connected: true, score: 0, lastSeenAt: 1 },
      { id: "player-three", nickname: "第三人", ready: false, connected: true, score: 0, lastSeenAt: 1 },
    ],
    totalRounds: 3 as const,
    answerSeconds: 15,
    currentRound: 0,
  };
  const refetch = vi.fn();
  const token = "a-valid-reconnect-token-123456";
  const mutation = (options: { onSuccess?: (value?: unknown) => void } = {}) => ({
    mutate: vi.fn(() => options.onSuccess?.({ state: room, token })),
    isPending: false,
  });
  return { room, refetch, token, mutation };
});

vi.mock("@/lib/trpc", () => ({
  trpc: {
    game: {
      getRoom: { useQuery: () => ({ data: window.localStorage.getItem("gan-hua-wang-room-code") ? mocks.room : undefined, isLoading: false, isError: false, refetch: mocks.refetch }) },
      createRoom: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      joinRoom: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      updateSettings: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      setReady: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      startGame: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      submitGuess: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      nextRound: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      endGame: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      heartbeat: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
      reconnectRoom: { useMutation: (options: { onSuccess?: (value?: unknown) => void }) => mocks.mutation(options) },
    },
  },
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe("Home 正式多人 lobby", () => {
  it("從首頁建立正式房間後顯示 lobby，且不顯示單人測試入口", () => {
    window.localStorage.setItem("gan-hua-wang-player-id", "player-test-123");
    render(<Home />);

    fireEvent.change(screen.getByPlaceholderText("例如：阿明"), { target: { value: "房主" } });
    fireEvent.click(screen.getByRole("button", { name: "建立房間" }));

    expect(screen.getByText("等大家進場")).toBeTruthy();
    expect(screen.getByText("3 / 9 位玩家")).toBeTruthy();
    expect(screen.getByText("老實人看答案秒數")).toBeTruthy();
    expect(screen.queryByText("單人測試模式・自動補 2 位玩家")).toBeNull();
    expect(screen.queryByText("選擇要測試的角色")).toBeNull();
  });
});
