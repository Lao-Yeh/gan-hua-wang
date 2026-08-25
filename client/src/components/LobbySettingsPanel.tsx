import React, { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { LOBBY_ROUNDS } from "@/lib/lobbySettings";

type Props = {
  isHost: boolean;
  totalRounds: 1 | 3 | 5;
  answerSeconds: number;
  onUpdate: (next: { totalRounds: 1 | 3 | 5; answerSeconds: number }) => void;
};

export default function LobbySettingsPanel({ isHost, totalRounds, answerSeconds, onUpdate }: Props) {
  const [draftAnswerSeconds, setDraftAnswerSeconds] = useState(answerSeconds);

  useEffect(() => {
    setDraftAnswerSeconds(answerSeconds);
  }, [answerSeconds]);

  if (!isHost) return null;
  return <section aria-label="房間設定" className="rounded-[1.5rem] border border-[#ffd84a]/30 bg-[#1a1e1d] p-4">
    <div className="mb-4 flex items-center justify-between"><div><div className="text-[10px] font-bold uppercase tracking-[.18em] text-[#53d99a]">Room settings</div><h2 className="text-xl font-black">這桌怎麼玩？</h2></div><Timer className="text-[#ffd84a]" /></div>
    <div className="space-y-4"><div><label className="mb-2 block text-sm font-bold text-[#b7c0ba]">遊戲回合</label><div className="grid grid-cols-3 gap-2">{LOBBY_ROUNDS.map(round => <button type="button" key={round} data-round={round} aria-pressed={totalRounds === round} onClick={() => onUpdate({ totalRounds: round, answerSeconds })} className={`tap rounded-xl border px-3 py-3 text-sm font-black ${totalRounds === round ? "border-[#ffd84a] bg-[#ffd84a] text-[#111313]" : "border-[#38413e] bg-[#252b29] text-[#b7c0ba]"}`}>{round} 回合</button>)}</div></div><div><label className="mb-2 block text-sm font-bold text-[#b7c0ba]">老實人看答案秒數 <span className="font-normal text-[#68736c]">（5–120 秒）</span></label><div className="flex items-center gap-2"><input aria-label="老實人看答案秒數" type="range" min="5" max="120" value={draftAnswerSeconds} onChange={event => { const nextAnswerSeconds = Number(event.target.value); setDraftAnswerSeconds(nextAnswerSeconds); onUpdate({ totalRounds, answerSeconds: nextAnswerSeconds }); }} className="w-full accent-[#ffd84a]" /><span aria-live="polite" className="w-12 text-right font-black text-[#ffd84a]">{draftAnswerSeconds}s</span></div></div></div>
  </section>;
}
