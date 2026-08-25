import React from "react";
import { Button } from "@/components/ui/button";

type EndGameDialogProps = {
  open: boolean;
  isPending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function EndGameDialog({ open, isPending = false, onCancel, onConfirm }: EndGameDialogProps) {
  if (!open) return null;
  return <div className="fixed inset-0 z-30 grid place-items-end bg-black/70 p-4 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="end-game-title">
    <div className="w-full max-w-md rounded-[1.5rem] border border-[#ff735c]/50 bg-[#1a1e1d] p-5">
      <div className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-[#ff9a8a]">End game</div>
      <h3 id="end-game-title" className="text-2xl font-black text-[#f4f0e6]">確定要結束遊戲嗎？</h3>
      <p className="mt-2 text-sm leading-6 text-[#b7c0ba]">這會立即結束所有玩家的房間，並顯示目前分數；此操作不能復原。</p>
      <div className="mt-5 flex gap-3">
        <Button variant="outline" onClick={onCancel} className="h-12 flex-1 rounded-xl border-[#38413e] bg-transparent font-black text-[#f4f0e6]">取消</Button>
        <Button onClick={onConfirm} disabled={isPending} className="h-12 flex-1 rounded-xl bg-[#ff735c] font-black text-[#111313]">確認結束</Button>
      </div>
    </div>
  </div>;
}
