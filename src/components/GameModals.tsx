import React from 'react';
import { HudSnapshot } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onNextStage,
  onRestart,
  onBackToTitle,
}) => {
  if (hud.phase === 'title' || hud.phase === 'playing') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(9, 13, 22, 0.82)' }}
      role="dialog"
      aria-modal="true"
    >
      {hud.phase === 'paused' && (
        <div className="w-full max-w-sm rounded-xl border border-slate-700/80 bg-[#111827] p-6 text-center shadow-2xl">
          <div className="text-xs font-medium tracking-wider text-slate-400">
            第 {hud.stage} 關 · {hud.stageName}
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">遊戲暫停</h2>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg bg-slate-900/90 p-3 border border-slate-800">
            <div>
              <div className="text-[11px] text-slate-400">目前分數</div>
              <div className="font-mono-num text-lg font-bold text-slate-100">
                {hud.score.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">剩餘磚塊</div>
              <div className="font-mono-num text-lg font-bold text-slate-100">
                {hud.bricksRemaining} / {hud.bricksTotal}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              繼續遊戲
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
            >
              重新開始
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full rounded-lg px-5 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-200 cursor-pointer"
            >
              返回主畫面
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'stage_clear' && (
        <div className="w-full max-w-sm rounded-xl border border-emerald-500/40 bg-[#111827] p-6 text-center shadow-2xl">
          <div className="text-xs font-medium tracking-wider text-emerald-400">
            關卡突破 · +500 通關獎勵
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
            {hud.stageName} 完成
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-slate-900/90 p-3 border border-slate-800">
            <div>
              <div className="text-[11px] text-slate-400">分數</div>
              <div className="font-mono-num text-base font-bold text-slate-100">
                {hud.score.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">最高連擊</div>
              <div className="font-mono-num text-base font-bold text-amber-400">
                ×{Math.max(1, hud.maxCombo)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">用時</div>
              <div className="font-mono-num text-base font-bold text-slate-100">
                {formatTime(hud.elapsedTime)}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onNextStage}
              className="w-full rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              前往第 {hud.stage + 1} 關
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full rounded-lg px-5 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-200 cursor-pointer"
            >
              返回主畫面
            </button>
          </div>
        </div>
      )}

      {hud.phase === 'gameover' && (
        <div
          className={`w-full max-w-sm rounded-xl border bg-[#111827] p-6 text-center shadow-2xl ${
            hud.victory ? 'border-amber-400/50' : 'border-rose-500/40'
          }`}
        >
          <div
            className={`text-xs font-medium tracking-wider ${
              hud.victory ? 'text-amber-400' : 'text-rose-400'
            }`}
          >
            {hud.victory ? '全五關卡完全制霸' : `止步於第 ${hud.stage} 關 · ${hud.stageName}`}
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
            {hud.victory ? '勝利通關！' : '挑戰結束'}
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg bg-slate-900/90 p-3 border border-slate-800">
            <div>
              <div className="text-[11px] text-slate-400">最終分數</div>
              <div className="font-mono-num text-base font-bold text-slate-100">
                {hud.score.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">歷史最高</div>
              <div className="font-mono-num text-base font-bold text-amber-400">
                {hud.bestScore.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">擊破磚塊</div>
              <div className="font-mono-num text-base font-bold text-slate-100">
                {hud.bricksBrokenTotal}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              再玩一次
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full rounded-lg px-5 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-200 cursor-pointer"
            >
              返回主畫面
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
