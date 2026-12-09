import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { arcadeAudio } from './game/audio';
import {
  createWorld,
  getHudSnapshot,
  launchAttachedBalls,
  loadStage,
  startNewRun,
  stepWorld,
} from './game/physics';
import { renderWorld } from './game/renderer';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  DifficultyMode,
  GamePhase,
  GameWorld,
  HudSnapshot,
} from './game/types';

const LS_BEST_KEY = 'prism_breaker_best_score';
const LS_STAGE_KEY = 'prism_breaker_unlocked_stage';

function readStoredInt(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= fallback ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredInt(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.round(value)));
  } catch {
    // Ignore storage quota errors
  }
}

function syncBodyState(phase: GamePhase): void {
  if (typeof document === 'undefined') return;
  if (phase === 'stage_clear' || phase === 'gameover') {
    document.body.dataset.state = 'gameover';
  } else {
    document.body.dataset.state = phase;
  }
}

function hudChanged(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.phase !== b.phase ||
    a.score !== b.score ||
    a.bestScore !== b.bestScore ||
    a.lives !== b.lives ||
    a.stage !== b.stage ||
    a.combo !== b.combo ||
    a.bricksRemaining !== b.bricksRemaining ||
    a.ballAttached !== b.ballAttached ||
    Math.ceil(a.activePowerUps.wide * 10) !== Math.ceil(b.activePowerUps.wide * 10) ||
    Math.ceil(a.activePowerUps.pierce * 10) !== Math.ceil(b.activePowerUps.pierce * 10) ||
    Math.ceil(a.activePowerUps.laser * 10) !== Math.ceil(b.activePowerUps.laser * 10) ||
    Math.ceil(a.activePowerUps.slow * 10) !== Math.ceil(b.activePowerUps.slow * 10)
  );
}

export default function App() {
  const initialBest = readStoredInt(LS_BEST_KEY, 0);
  const initialUnlocked = Math.min(5, readStoredInt(LS_STAGE_KEY, 1));
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const worldRef = useRef<GameWorld | null>(null);
  if (!worldRef.current) {
    const w = createWorld({ bestScore: initialBest, difficulty: 'standard', stage: 1 });
    if (autostart) {
      startNewRun(w, 'standard', 1);
    }
    worldRef.current = w;
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const pointerXRef = useRef<number | null>(null);
  const launchQueuedRef = useRef<boolean>(false);

  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [highestUnlockedStage, setHighestUnlockedStage] = useState<number>(initialUnlocked);
  const [muted, setMuted] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(worldRef.current!));
  const lastHudRef = useRef<HudSnapshot>(hud);

  const commitHud = useCallback((next: HudSnapshot) => {
    syncBodyState(next.phase);
    if (next.bestScore > readStoredInt(LS_BEST_KEY, 0)) {
      writeStoredInt(LS_BEST_KEY, next.bestScore);
    }
    if (next.stage > readStoredInt(LS_STAGE_KEY, 1)) {
      writeStoredInt(LS_STAGE_KEY, next.stage);
      setHighestUnlockedStage((prev) => Math.max(prev, next.stage));
    }
    if (hudChanged(lastHudRef.current, next)) {
      lastHudRef.current = next;
      setHud(next);
    }
  }, []);

  const commitHudRef = useRef(commitHud);
  commitHudRef.current = commitHud;

  const handleStart = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    keysPressedRef.current.clear();
    pointerXRef.current = null;
    launchQueuedRef.current = false;
    startNewRun(world, difficulty, selectedStage);
    const snap = getHudSnapshot(world);
    lastHudRef.current = snap;
    syncBodyState(snap.phase);
    setHud(snap);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
  }, [difficulty, selectedStage]);

  const handleResume = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.phase !== 'paused') return;
    keysPressedRef.current.clear();
    world.phase = 'playing';
    const snap = getHudSnapshot(world);
    lastHudRef.current = snap;
    syncBodyState('playing');
    setHud(snap);
    canvasRef.current?.focus();
  }, []);

  const handleTogglePause = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    if (world.phase === 'playing') {
      keysPressedRef.current.clear();
      world.phase = 'paused';
    } else if (world.phase === 'paused') {
      keysPressedRef.current.clear();
      world.phase = 'playing';
    } else {
      return;
    }
    const snap = getHudSnapshot(world);
    lastHudRef.current = snap;
    syncBodyState(snap.phase);
    setHud(snap);
  }, []);

  const handleRestart = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    keysPressedRef.current.clear();
    pointerXRef.current = null;
    launchQueuedRef.current = false;
    startNewRun(world, world.difficulty, selectedStage);
    const snap = getHudSnapshot(world);
    lastHudRef.current = snap;
    syncBodyState('playing');
    setHud(snap);
    canvasRef.current?.focus();
  }, [selectedStage]);

  const handleNextStage = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    keysPressedRef.current.clear();
    pointerXRef.current = null;
    launchQueuedRef.current = false;
    const nextStage = Math.min(5, world.stage + 1);
    setHighestUnlockedStage((prev) => {
      const updated = Math.max(prev, nextStage);
      writeStoredInt(LS_STAGE_KEY, updated);
      return updated;
    });
    loadStage(world, nextStage);
    world.phase = 'playing';
    const snap = getHudSnapshot(world);
    lastHudRef.current = snap;
    syncBodyState('playing');
    setHud(snap);
    canvasRef.current?.focus();
  }, []);

  const handleBackToTitle = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    keysPressedRef.current.clear();
    pointerXRef.current = null;
    launchQueuedRef.current = false;
    const fresh = createWorld({
      bestScore: world.bestScore,
      difficulty,
      stage: selectedStage,
    });
    worldRef.current = fresh;
    const snap = getHudSnapshot(fresh);
    lastHudRef.current = snap;
    syncBodyState('title');
    setHud(snap);
  }, [difficulty, selectedStage]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      arcadeAudio.setMuted(next);
      return next;
    });
  }, []);

  const handlersRef = useRef({
    handleStart,
    handleTogglePause,
    handleRestart,
    handleNextStage,
    handleToggleMute,
  });
  handlersRef.current = {
    handleStart,
    handleTogglePause,
    handleRestart,
    handleNextStage,
    handleToggleMute,
  };

  // Sync initial body state
  useEffect(() => {
    syncBodyState(worldRef.current?.phase ?? 'title');
  }, []);

  // Main 60fps loop + global keyboard listeners mounted once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = ARENA_WIDTH * dpr;
    canvas.height = ARENA_HEIGHT * dpr;

    const onKeyDown = (e: KeyboardEvent) => {
      const world = worldRef.current;
      if (!world) return;

      if (['ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.code === 'KeyM') {
        handlersRef.current.handleToggleMute();
        return;
      }

      if (world.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          handlersRef.current.handleStart();
        }
        return;
      }

      if (world.phase === 'stage_clear') {
        if (e.code === 'Enter' || e.code === 'Space') {
          handlersRef.current.handleNextStage();
        }
        return;
      }

      if (world.phase === 'gameover') {
        if (e.code === 'Enter' || e.code === 'Space') {
          handlersRef.current.handleRestart();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        handlersRef.current.handleTogglePause();
        return;
      }

      if (e.code === 'KeyR' && (world.phase === 'playing' || world.phase === 'paused')) {
        handlersRef.current.handleRestart();
        return;
      }

      if (world.phase === 'playing') {
        if (
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.code === 'KeyA' ||
          e.code === 'KeyD'
        ) {
          keysPressedRef.current.add(e.code);
          // Keyboard takes priority over stale mouse position
          pointerXRef.current = null;
        }
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          launchQueuedRef.current = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
    };

    const clearInputs = () => {
      keysPressedRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const world = worldRef.current;
      if (world) {
        const dt = (now - lastTime) / 1000;
        lastTime = now;

        const keys = keysPressedRef.current;
        const left = keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0;
        const right = keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0;
        const moveDir = right - left;

        const launchPressed = launchQueuedRef.current;
        launchQueuedRef.current = false;

        stepWorld(
          world,
          dt,
          {
            moveDir,
            pointerX: pointerXRef.current,
            launchPressed,
          },
          {
            onSound: (ev) => arcadeAudio.play(ev),
            onHudSync: (snap) => commitHudRef.current(snap),
          },
        );

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderWorld(ctx, world, now / 1000);
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, []);

  const updatePointerFromClientX = useCallback((clientX: number, targetEl: HTMLElement | null) => {
    const el = targetEl ?? canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = (clientX - rect.left) / rect.width;
    pointerXRef.current = normX * ARENA_WIDTH;
  }, []);

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (worldRef.current?.phase !== 'playing') return;
      updatePointerFromClientX(e.clientX, e.currentTarget);
    },
    [updatePointerFromClientX],
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const world = worldRef.current;
      if (!world || world.phase !== 'playing') return;
      updatePointerFromClientX(e.clientX, e.currentTarget);
      if (world.balls.some((b) => b.attached) || world.activeTimers.laser > 0) {
        launchAttachedBalls(world, {
          onSound: (ev) => arcadeAudio.play(ev),
          onHudSync: commitHud,
        });
        launchQueuedRef.current = true;
      }
    },
    [commitHud, updatePointerFromClientX],
  );

  const handleTouchPadPointer = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const world = worldRef.current;
      if (!world || world.phase !== 'playing') return;
      updatePointerFromClientX(e.clientX, e.currentTarget);
    },
    [updatePointerFromClientX],
  );

  return (
    <main className="relative flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-[#090D16] text-slate-100">
      {/* Top Perimeter HUD Bar (hidden on Title screen) */}
      {hud.phase !== 'title' && (
        <div
          role="region"
          aria-label="遊戲資訊列"
          className="w-full shrink-0 border-b border-slate-800/80 bg-[#0B101B]"
        >
          <GameHud
            hud={hud}
            muted={muted}
            onToggleMute={handleToggleMute}
            onTogglePause={handleTogglePause}
            onRestart={handleRestart}
          />
        </div>
      )}

      {/* Main Playfield Canvas Container */}
      <div className="min-h-0 w-full flex-1 p-2 sm:p-4">
        <div className="flex h-full w-full items-center justify-center [container-type:size]">
          <div
            className="relative flex items-center justify-center rounded-lg border border-slate-800 bg-[#0B101B] shadow-2xl overflow-hidden"
            style={{
              width: `min(100%, calc(100cqh * ${ARENA_WIDTH} / ${ARENA_HEIGHT}))`,
              aspectRatio: `${ARENA_WIDTH} / ${ARENA_HEIGHT}`,
            }}
          >
            <canvas
              ref={canvasRef}
              data-testid="game-canvas"
              tabIndex={0}
              onPointerMove={handleCanvasPointerMove}
              onPointerDown={handleCanvasPointerDown}
              className="block h-full w-full cursor-crosshair outline-none"
            />
          </div>
        </div>
      </div>

      {/* Mobile Touch Slide Pad (only visible on small touch screens while playing) */}
      {hud.phase === 'playing' && (
        <div
          className="flex w-full max-w-[440px] shrink-0 items-center justify-between gap-3 px-3 pb-3 md:hidden"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handleTouchPadPointer(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') {
              handleTouchPadPointer(e);
            }
          }}
        >
          <div className="flex h-14 flex-1 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-xs font-medium text-slate-300">
            左右滑動控制擋板
          </div>
          {hud.ballAttached && (
            <button
              type="button"
              onClick={() => {
                if (worldRef.current) {
                  launchAttachedBalls(worldRef.current, {
                    onSound: (ev) => arcadeAudio.play(ev),
                    onHudSync: commitHud,
                  });
                }
              }}
              className="h-14 rounded-lg bg-amber-500 px-5 text-sm font-bold text-slate-950 active:bg-amber-400"
            >
              發球
            </button>
          )}
        </div>
      )}

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && (
        <TitleScreen
          bestScore={hud.bestScore}
          highestUnlockedStage={highestUnlockedStage}
          selectedStage={selectedStage}
          difficulty={difficulty}
          onSelectStage={setSelectedStage}
          onSelectDifficulty={setDifficulty}
          onStart={handleStart}
        />
      )}

      {/* Pause / Stage Clear / Game Over Modals */}
      <GameModals
        hud={hud}
        onResume={handleResume}
        onNextStage={handleNextStage}
        onRestart={handleRestart}
        onBackToTitle={handleBackToTitle}
      />
    </main>
  );
}
