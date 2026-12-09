import React from 'react';
import { ActivePowerUpTimers, HudSnapshot, MAX_LIVES } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

const POWERUP_HUD_META: Array<{ key: keyof ActivePowerUpTimers; label: string; color: string }> = [
  { key: 'wide', label: '加寬', color: '#3B82F6' },
  { key: 'pierce', label: '穿透', color: '#F59E0B' },
  { key: 'laser', label: '雷射', color: '#F43F5E' },
  { key: 'slow', label: '緩速', color: '#8B5CF6' },
];

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
  onRestart,
}) => {
  const activePowers = POWERUP_HUD_META.filter((p) => hud.activePowerUps[p.key] > 0);

  return (
    <div className="mx-auto flex w-full max-w-[920px] items-center justify-between gap-4 px-3 py-2 sm:px-4">
      {/* Left: Score & Combo */}
      <div className="flex items-baseline gap-4 sm:gap-6">
        <div>
          <div className="text-[11px] font-medium tracking-wider text-slate-400">分數</div>
          <div
            data-testid="hud-score"
            className="font-mono-num text-xl font-bold leading-none text-slate-50 sm:text-2xl"
          >
            {hud.score.toLocaleString('en-US')}
          </div>
        </div>

        <div className="hidden sm:block">
          <div className="text-[11px] font-medium tracking-wider text-slate-400">最高</div>
          <div className="font-mono-num text-base font-bold leading-none text-slate-300">
            {hud.bestScore.toLocaleString('en-US')}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium tracking-wider text-slate-400">連擊</div>
          <div
            className={`font-mono-num text-base font-bold leading-none sm:text-lg ${
              hud.combo >= 3 ? 'text-amber-400' : 'text-slate-300'
            }`}
          >
            ×{Math.max(1, hud.combo)}
          </div>
        </div>

        {/* Active Power-Up Timers (inline, no pills) */}
        {activePowers.length > 0 && (
          <div className="hidden md:flex items-center gap-3 pl-2 border-l border-slate-700/70">
            {activePowers.map((p) => (
              <div key={p.key} className="flex items-center gap-1.5 text-xs">
                <span className="font-medium" style={{ color: p.color }}>
                  {p.label}
                </span>
                <span className="font-mono-num text-slate-300">
                  {hud.activePowerUps[p.key].toFixed(1)}s
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: Lives Pips & Utility Controls */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Vitality Sockets */}
        <div
          className="flex items-center gap-1.5"
          aria-label={`剩餘生命 ${hud.lives} / ${MAX_LIVES}`}
          data-testid="hud-lives"
        >
          {Array.from({ length: MAX_LIVES }).map((_, idx) => {
            const alive = idx < hud.lives;
            return (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="7"
                  width="20"
                  height="10"
                  rx="4"
                  fill={alive ? '#F59E0B' : 'rgba(30, 41, 59, 0.7)'}
                  stroke={alive ? '#FDE68A' : '#475569'}
                  strokeWidth="2"
                />
                {alive && (
                  <rect x="6" y="10" width="12" height="2" rx="1" fill="#FEF3C7" />
                )}
              </svg>
            );
          })}
        </div>

        {/* Compact Icon Utility Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? '取消靜音 (M)' : '靜音 (M)'}
            title={muted ? '取消靜音 (M)' : '靜音 (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-200 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="暫停遊戲 (P)"
            title="暫停遊戲 (P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-200 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="重新開始 (R)"
            title="重新開始 (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-200 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
