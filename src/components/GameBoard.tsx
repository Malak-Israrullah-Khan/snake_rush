import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import { GRID_SIZE } from '../constants/gameConfig';
import { RenderSnapshot } from '../hooks/useSnakeGame';
import { Direction, GameStatus, Point } from '../types/game';

interface GameBoardProps {
  status: GameStatus;
  score: number;
  highScore: number;
  foodCount: number;
  isNewHighScore: boolean;
  crashShakeKey: number;
  stepSimulation: (now: number, dtSeconds: number) => RenderSnapshot;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onSwipeDirection: (dir: Direction) => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  snapshot: RenderSnapshot,
  cellSize: number,
  now: number,
  prefersReducedMotion: boolean
) {
  const { prevSnake, snake, direction, progress, eatFlashTime } = snapshot;
  if (snake.length === 0) return;

  const t = prefersReducedMotion ? 1 : progress;
  const grew = snake.length > prevSnake.length;

  const prevHead = prevSnake[0] ?? snake[0];
  const currHead = snake[0];
  const interpHead: Point = {
    x: lerp(prevHead.x, currHead.x, t),
    y: lerp(prevHead.y, currHead.y, t),
  };

  const prevTail = prevSnake[prevSnake.length - 1] ?? snake[snake.length - 1];
  const currTail = snake[snake.length - 1];
  const interpTail: Point = grew
    ? { x: prevTail.x, y: prevTail.y }
    : {
        x: lerp(prevTail.x, currTail.x, t),
        y: lerp(prevTail.y, currTail.y, t),
      };

  // Ordered path from tail tip through interior corners to head tip
  const points: Point[] = [interpTail];
  for (let i = snake.length - 2; i >= 1; i--) {
    points.push(snake[i]);
  }
  points.push(interpHead);

  // Convert grid points to canvas pixel centers
  const pxPoints = points.map((p) => ({
    x: (p.x + 0.5) * cellSize,
    y: (p.y + 0.5) * cellSize,
  }));

  const bodyWidth = cellSize * 0.72;
  const eatPulse =
    eatFlashTime > 0 && now - eatFlashTime < 220
      ? 1 + Math.sin(((now - eatFlashTime) / 220) * Math.PI) * 0.14
      : 1;

  // Outer neon aura
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(34, 255, 102, 0.48)';
  ctx.shadowBlur = cellSize * 0.75;
  ctx.strokeStyle = 'rgba(34, 255, 102, 0.22)';
  ctx.lineWidth = bodyWidth * 1.18 * eatPulse;

  ctx.beginPath();
  ctx.moveTo(pxPoints[0].x, pxPoints[0].y);
  for (let i = 1; i < pxPoints.length; i++) {
    ctx.lineTo(pxPoints[i].x, pxPoints[i].y);
  }
  ctx.stroke();
  ctx.restore();

  // Main body gradient from tail to head
  const tailPx = pxPoints[0];
  const headPx = pxPoints[pxPoints.length - 1];
  const gradient = ctx.createLinearGradient(tailPx.x, tailPx.y, headPx.x, headPx.y);
  gradient.addColorStop(0, '#0D9448');
  gradient.addColorStop(0.55, '#16DB65');
  gradient.addColorStop(1, '#39FF7A');

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = gradient;
  ctx.lineWidth = bodyWidth * eatPulse;

  ctx.beginPath();
  ctx.moveTo(pxPoints[0].x, pxPoints[0].y);
  for (let i = 1; i < pxPoints.length; i++) {
    ctx.lineTo(pxPoints[i].x, pxPoints[i].y);
  }
  ctx.stroke();

  // Inner highlight ridge along spine for depth
  ctx.strokeStyle = 'rgba(220, 255, 232, 0.28)';
  ctx.lineWidth = bodyWidth * 0.22;
  ctx.beginPath();
  ctx.moveTo(pxPoints[0].x, pxPoints[0].y);
  for (let i = 1; i < pxPoints.length; i++) {
    ctx.lineTo(pxPoints[i].x, pxPoints[i].y);
  }
  ctx.stroke();
  ctx.restore();

  // Draw directional eyes on the head
  ctx.save();
  const eyeOffsetForward = cellSize * 0.14;
  const eyeOffsetSide = cellSize * 0.17;
  let fx = 0;
  let fy = 0;
  let sx = 0;
  let sy = 0;

  if (direction === 'RIGHT') {
    fx = 1;
    sy = 1;
  } else if (direction === 'LEFT') {
    fx = -1;
    sy = 1;
  } else if (direction === 'UP') {
    fy = -1;
    sx = 1;
  } else {
    fy = 1;
    sx = 1;
  }

  const eyeRadius = Math.max(2, cellSize * 0.095);
  const eye1 = {
    x: headPx.x + fx * eyeOffsetForward + sx * eyeOffsetSide,
    y: headPx.y + fy * eyeOffsetForward + sy * eyeOffsetSide,
  };
  const eye2 = {
    x: headPx.x + fx * eyeOffsetForward - sx * eyeOffsetSide,
    y: headPx.y + fy * eyeOffsetForward - sy * eyeOffsetSide,
  };

  ctx.fillStyle = '#06130B';
  ctx.beginPath();
  ctx.arc(eye1.x, eye1.y, eyeRadius, 0, Math.PI * 2);
  ctx.arc(eye2.x, eye2.y, eyeRadius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle eye glint
  ctx.fillStyle = '#ECFDF5';
  const glintRadius = eyeRadius * 0.36;
  ctx.beginPath();
  ctx.arc(eye1.x + fx * glintRadius * 0.5, eye1.y + fy * glintRadius * 0.5, glintRadius, 0, Math.PI * 2);
  ctx.arc(eye2.x + fx * glintRadius * 0.5, eye2.y + fy * glintRadius * 0.5, glintRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  food: Point,
  cellSize: number,
  now: number,
  prefersReducedMotion: boolean
) {
  const cx = (food.x + 0.5) * cellSize;
  const cy = (food.y + 0.5) * cellSize;
  const pulse = prefersReducedMotion ? 1 : 1 + Math.sin(now * 0.0065) * 0.11;
  const baseRadius = cellSize * 0.32 * pulse;

  // Ambient glow
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, baseRadius * 0.1, cx, cy, cellSize * 0.85);
  glow.addColorStop(0, 'rgba(255, 77, 109, 0.52)');
  glow.addColorStop(0.55, 'rgba(255, 77, 109, 0.14)');
  glow.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, cellSize * 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Crisp core orb
  const coreGrad = ctx.createRadialGradient(
    cx - baseRadius * 0.28,
    cy - baseRadius * 0.28,
    baseRadius * 0.1,
    cx,
    cy,
    baseRadius
  );
  coreGrad.addColorStop(0, '#FFCCD5');
  coreGrad.addColorStop(0.45, '#FF4D6D');
  coreGrad.addColorStop(1, '#C9184A');

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const GameBoard: React.FC<GameBoardProps> = ({
  status,
  score,
  highScore,
  foodCount,
  isNewHighScore,
  crashShakeKey,
  stepSimulation,
  onStart,
  onResume,
  onRestart,
  onSwipeDirection,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const stepSimRef = useRef(stepSimulation);
  stepSimRef.current = stepSimulation;
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (crashShakeKey > 0) {
      setIsShaking(true);
    }
  }, [crashShakeKey]);

  // High-DPI canvas sizing and 60fps render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let dpr = 1;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      width = Math.floor(rect.width);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(width * dpr));
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    let animId = 0;
    let lastFrameTime = performance.now();

    const renderFrame = (now: number) => {
      const dtSeconds = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const snapshot = stepSimRef.current(now, dtSeconds);

      if (width > 0) {
        ctx.save();
        ctx.scale(dpr, dpr);

        // Background surface
        ctx.fillStyle = '#0B110E';
        ctx.fillRect(0, 0, width, width);

        const cellSize = width / GRID_SIZE;

        // Subtle checkerboard tint for instant spatial reading
        ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
        for (let y = 0; y < GRID_SIZE; y++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            if ((x + y) % 2 === 1) {
              ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            }
          }
        }

        // Crisp grid lines
        ctx.strokeStyle = 'rgba(34, 255, 102, 0.065)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < GRID_SIZE; i++) {
          const pos = Math.round(i * cellSize) + 0.5;
          ctx.moveTo(pos, 0);
          ctx.lineTo(pos, width);
          ctx.moveTo(0, pos);
          ctx.lineTo(width, pos);
        }
        ctx.stroke();

        // Food orb
        drawFood(ctx, snapshot.food, cellSize, now, prefersReducedMotion);

        // Smooth continuous snake
        drawSnake(ctx, snapshot, cellSize, now, prefersReducedMotion);

        // Particle bursts
        for (const p of snapshot.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x * cellSize, p.y * cellSize, p.size * (width / 520), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }, []);

  // Swipe gesture detection on the board
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1 || status !== 'PLAYING') return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    const threshold = 22;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      onSwipeDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      onSwipeDirection(dy > 0 ? 'DOWN' : 'UP');
    }

    // Reset anchor so continuous swiping works smoothly without lifting finger
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  return (
    <div
      className={`relative w-full aspect-square rounded-2xl border border-[#1E2E26] bg-[#0B110E] shadow-[0_0_50px_rgba(34,255,102,0.06)] overflow-hidden select-none touch-none ${
        isShaking ? 'animate-board-shake' : ''
      }`}
      ref={containerRef}
      onAnimationEnd={() => setIsShaking(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <canvas
        ref={canvasRef}
        aria-label="Snake Rush playing board"
        className="block w-full h-full"
      />

      {/* Ready / Start Overlay */}
      {status === 'IDLE' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080C0A]/78 backdrop-blur-[3px] p-6 text-center">
          <p className="text-xs font-medium tracking-wider uppercase text-[#22FF66] mb-2">
            Ready to Play
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2 text-balance">
            Snake Rush
          </h2>
          <p className="text-sm text-[#9CB3A6] max-w-xs mb-6 leading-relaxed">
            Collect glowing orbs to score +10 points and build speed. Avoid the walls and your own tail.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-[#22FF66] text-[#05140A] font-semibold text-sm tracking-wide hover:bg-[#4BFF82] active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(34,255,102,0.35)] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Game
          </button>
          <p className="mt-4 text-xs text-[#6E8578]">
            Press <span className="font-mono text-[#A8C4B4]">Space</span> or{' '}
            <span className="font-mono text-[#A8C4B4]">Enter</span> to begin
          </p>
        </div>
      )}

      {/* Paused Overlay */}
      {status === 'PAUSED' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080C0A]/80 backdrop-blur-[4px] p-6 text-center">
          <p className="text-xs font-medium tracking-wider uppercase text-[#22FF66] mb-1.5">
            Game Paused
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white mb-5">
            Take a Breather
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#22FF66] text-[#05140A] font-semibold text-sm hover:bg-[#4BFF82] active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(34,255,102,0.3)] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#283B31] bg-[#121A16] text-[#ECFDF5] font-medium text-sm hover:border-[#22FF66]/50 hover:bg-[#17221C] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
            >
              <RotateCcw className="w-4 h-4" />
              Restart
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {status === 'GAME_OVER' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080C0A]/86 backdrop-blur-[5px] p-6 text-center">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#FF4D6D] mb-1.5">
            Collision Detected
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4">
            Game Over
          </h2>

          {isNewHighScore && score > 0 && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22FF66] mb-3">
              <Trophy className="w-3.5 h-3.5" />
              <span>New Highest Score</span>
            </div>
          )}

          <div className="w-full max-w-[260px] rounded-xl border border-[#1E2E26] bg-[#101714]/95 px-5 py-4 mb-6">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs text-[#8BA396]">Final Score</span>
              <span className="font-mono tabular-nums text-2xl font-bold text-white">
                {score}
              </span>
            </div>
            <div className="h-px bg-[#1E2E26] my-2.5" />
            <div className="flex items-center justify-between text-xs text-[#8BA396]">
              <span>Best Score · {foodCount} Orbs</span>
              <span className="font-mono tabular-nums font-semibold text-[#22FF66]">
                {highScore}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-[#22FF66] text-[#05140A] font-semibold text-sm tracking-wide hover:bg-[#4BFF82] active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(34,255,102,0.35)] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};
