// @vitest-environment jsdom
import React, { useState } from "react";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LobbySettingsPanel from "./LobbySettingsPanel";
import { createLobbySettingsUpdater } from "@/lib/lobbySettingsController";

afterEach(() => cleanup());

describe("LobbySettingsPanel", () => {
  it("房主看得到設定，非房主不渲染設定區", () => {
    const { unmount } = render(<LobbySettingsPanel isHost totalRounds={3} answerSeconds={15} onUpdate={vi.fn()} />);
    expect(screen.getByRole("region", { name: "房間設定" })).toBeTruthy();
    expect(screen.getByLabelText("老實人看答案秒數")).toBeTruthy();
    unmount();

    render(<LobbySettingsPanel isHost={false} totalRounds={3} answerSeconds={15} onUpdate={vi.fn()} />);
    expect(screen.queryByRole("region", { name: "房間設定" })).toBeNull();
  });

  it("滑桿變更會立即顯示新秒數並交給 updateSettings", () => {
    const mutation = { mutate: vi.fn() };
    const onUpdate = createLobbySettingsUpdater(mutation, { code: "ABC123", playerId: "host", token: "signed-token" });
    render(<LobbySettingsPanel isHost totalRounds={3} answerSeconds={15} onUpdate={onUpdate} />);

    fireEvent.change(screen.getByLabelText("老實人看答案秒數"), { target: { value: "90" } });

    expect(screen.getByText("90s")).toBeTruthy();
    expect(mutation.mutate).toHaveBeenCalledWith({ code: "ABC123", playerId: "host", token: "signed-token", totalRounds: 3, answerSeconds: 90 });
  });

  it("伺服器回傳舊值造成父層重繪時，不會讓滑桿回彈", () => {
    const mutation = { mutate: vi.fn() };
    const onUpdate = createLobbySettingsUpdater(mutation, { code: "ABC123", playerId: "host", token: "signed-token" });

    function Harness() {
      const [, rerender] = useState(0);
      return <>
        <button type="button" onClick={() => rerender(value => value + 1)}>重新渲染</button>
        <LobbySettingsPanel isHost totalRounds={3} answerSeconds={15} onUpdate={next => { onUpdate(next); rerender(value => value + 1); }} />
      </>;
    }

    render(<Harness />);
    fireEvent.change(screen.getByLabelText("老實人看答案秒數"), { target: { value: "75" } });

    expect(screen.getByText("75s")).toBeTruthy();
    expect(mutation.mutate).toHaveBeenCalledWith({ code: "ABC123", playerId: "host", token: "signed-token", totalRounds: 3, answerSeconds: 75 });
  });

  it("點擊回合按鈕會保留目前秒數並更新回合", () => {
    const onUpdate = vi.fn();
    render(<LobbySettingsPanel isHost totalRounds={3} answerSeconds={30} onUpdate={onUpdate} />);

    fireEvent.click(screen.getByRole("button", { name: "5 回合" }));

    expect(onUpdate).toHaveBeenCalledWith({ totalRounds: 5, answerSeconds: 30 });
  });
});
