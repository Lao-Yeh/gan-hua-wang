// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import EndGameDialog from "./EndGameDialog";

describe("EndGameDialog", () => {
  afterEach(() => cleanup());
  it("取消只關閉對話框，不會觸發結束遊戲 mutation", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<EndGameDialog open onCancel={onCancel} onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("確認才會觸發結束遊戲 mutation", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<EndGameDialog open onCancel={onCancel} onConfirm={onConfirm} />);

    const confirmButton = screen.getByText("確認結束").closest("button");
    expect(confirmButton).toBeTruthy();
    fireEvent.click(confirmButton!);

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
