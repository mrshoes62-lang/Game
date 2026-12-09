import React from 'react';
import { LEVELS } from '../game/levels';
import { DifficultyMode } from '../game/types';

interface TitleScreenProps {
  bestScore: number;
  highestUnlockedStage: number;
  selectedStage: number;
  difficulty: DifficultyMode;
  onSelectStage: (stage: number) => void;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestScore,
  highestUnlockedStage,
  selectedStage,
  difficulty,
  onSelectStage,
  onSelectDifficulty,
  onStart,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 pointer-events-none"
      style={{
        background:
          'radial-gradient(circle at 50% 44%, rgba(9, 13, 22, 0.62) 0%, rgba(9, 13, 22, 0.88) 70%, rgba(9, 13, 22, 0.96) 100%)',
      }}
    >
      {/* Top quiet best-score readout */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="tracking-wider font-display uppercase text-slate-300">
          PRISM BREAKER
        </span>
        <span className="font-mono-num text-slate-300">
          最高紀錄 {bestScore.toLocaleString('en-US')}
        </span>
      </div>

      {/* Center Negative-Space Title Lockup & Controls */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center pointer-events-auto">
        {/* Custom inline SVG Title Emblem */}
        <svg
          viewBox="0 0 360 96"
          className="mb-3 h-20 w-auto sm:h-24"
          aria-label="棱鏡破磚 Prism Breaker"
        >
          {/* Geometric shattered brick + prism diamond */}
          <g transform="translate(18, 16)">
            <rect x="0" y="10" width="28" height="14" rx="3" fill="#F43F5E" />
            <rect x="0" y="10" width="28" height="4" rx="1.5" fill="#FDA4AF" opacity="0.45" />
            <rect x="34" y="10" width="28" height="14" rx="3" fill="#F59E0B" />
            <rect x="34" y="10" width="28" height="4" rx="1.5" fill="#FDE68A" opacity="0.45" />
            <rect x="14" y="30" width="32" height="14" rx="3" fill="#3B82F6" />
            <rect x="14" y="30" width="32" height="4" rx="1.5" fill="#BFDBFE" opacity="0.45" />
            <circle cx="58" cy="48" r="6" fill="#F8FAFC" />
            <path d="M5 58 L62 58" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
            <path d="M5 58 L16 58" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
          </g>
          <text
            x="104"
            y="48"
            fill="#F8FAFC"
            fontFamily="Noto Sans TC, Outfit, sans-serif"
            fontWeight="900"
            fontSize="36"
            letterSpacing="2"
          >
            棱鏡破磚
          </text>
          <text
            x="106"
            y="74"
            fill="#94A3B8"
            fontFamily="Outfit, sans-serif"
            fontWeight="700"
            fontSize="14"
            letterSpacing="5"
          >
            PRISM BREAKER
          </text>
        </svg>

        <p className="mb-6 max-w-sm text-sm leading-relaxed text-slate-300">
          精準控球角度、擊碎裝甲與引爆核心，收集五種強化膠囊突破五座棱鏡陣列。
        </p>

        {/* Difficulty Segmented Control */}
        <div className="mb-4 flex w-full max-w-xs items-center gap-1 rounded-lg bg-slate-900/90 p-1 border border-slate-700/70">
          <button
            type="button"
            onClick={() => onSelectDifficulty('standard')}
            className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              difficulty === 'standard'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            標準街機
          </button>
          <button
            type="button"
            onClick={() => onSelectDifficulty('rush')}
            className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              difficulty === 'rush'
                ? 'bg-rose-500 text-white font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            極速挑戰 ×1.5分
          </button>
        </div>

        {/* Stage Selector */}
        <div className="mb-2 flex items-center justify-center gap-2" role="group" aria-label="選擇關卡">
          {LEVELS.map((lvl) => {
            const locked = lvl.stage > highestUnlockedStage;
            const active = selectedStage === lvl.stage;
            return (
              <button
                key={lvl.stage}
                type="button"
                disabled={locked}
                onClick={() => onSelectStage(lvl.stage)}
                aria-label={`第 ${lvl.stage} 關：${lvl.name}${locked ? '（未解鎖）' : ''}`}
                className={`h-10 min-w-[44px] rounded-lg border px-3 font-mono-num text-sm font-bold transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : locked
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-600'
                      : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {lvl.stage}
              </button>
            );
          })}
        </div>
        <div className="mb-6 text-xs text-slate-400">
          第 {selectedStage} 關 · {LEVELS[selectedStage - 1]?.name}
        </div>

        {/* Primary Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full max-w-xs rounded-lg bg-amber-500 px-8 py-3.5 text-base font-bold text-slate-950 shadow-lg transition-transform duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
        >
          開始遊戲
        </button>
      </div>

      {/* Bottom flat inline control hint */}
      <div className="text-center text-xs text-slate-400">
        滑鼠 / A D / ← → 移動擋板 · 空白鍵 / 點擊 發球 · P / Esc 暫停 · M 靜音
      </div>
    </div>
  );
};
