import { useCallback, useEffect, useRef, useState } from 'react';
import {
  calculateSpeedMultiplier,
  calculateTickInterval,
  DIFFICULTY_STORAGE_KEY,
  DIRECTION_VECTORS,
  GRID_SIZE,
  HIGH_SCORE_STORAGE_KEY,
  INITIAL_DIRECTION,
  INITIAL_SNAKE,
  OPPOSITE_DIRECTION,
  POINTS_PER_FOOD,
  SOUND_STORAGE_KEY,
} from '../constants/gameConfig';
import { Difficulty, Direction, GameStatus, Particle, Point } from '../types/game';
import { soundEngine } from '../utils/sound';

function readStoredHighScore(): number {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function readStoredSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

function readStoredDifficulty(): Difficulty {
  try {
    const raw = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    if (raw === 'easy' || raw === 'medium' || raw === 'hard') {
      return raw;
    }
    return 'medium';
  } catch {
    return 'medium';
  }
}

function generateFood(occupied: Point[]): Point {
  const occupiedSet = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const freeCells: Point[] = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupiedSet.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return { x: 0, y: 0 };
  }

  const index = Math.floor(Math.random() * freeCells.length);
  return freeCells[index];
}

export interface RenderSnapshot {
  prevSnake: Point[];
  snake: Point[];
  food: Point;
  direction: Direction;
  progress: number;
  particles: Particle[];
  eatFlashTime: number;
}

export function useSnakeGame() {
  const [difficulty, setDifficultyState] = useState<Difficulty>(readStoredDifficulty);
  const [status, setStatus] = useState<GameStatus>('IDLE');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(readStoredHighScore);
  const [foodCount, setFoodCount] = useState(0);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(readStoredSoundEnabled);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [crashShakeKey, setCrashShakeKey] = useState(0);

  // Sync audio engine on mount and updates
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Simulation refs for 60fps canvas rendering without React re-render lag
  const statusRef = useRef<GameStatus>('IDLE');
  const difficultyRef = useRef<Difficulty>(difficulty);
  const scoreRef = useRef(0);
  const highScoreRef = useRef(highScore);
  const foodCountRef = useRef(0);

  const prevSnakeRef = useRef<Point[]>([...INITIAL_SNAKE]);
  const snakeRef = useRef<Point[]>([...INITIAL_SNAKE]);
  const foodRef = useRef<Point>(generateFood(INITIAL_SNAKE));
  const directionRef = useRef<Direction>(INITIAL_DIRECTION);
  const inputQueueRef = useRef<Direction[]>([]);
  const lastTickTimeRef = useRef<number>(performance.now());
  const pausedProgressRef = useRef<number>(1);
  const particlesRef = useRef<Particle[]>([]);
  const eatFlashTimeRef = useRef<number>(0);

  const spawnParticles = useCallback((cell: Point, color: string, count: number) => {
    const next: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 1.6 + Math.random() * 2.8;
      next.push({
        x: cell.x + 0.5,
        y: cell.y + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 0.35 + Math.random() * 0.2,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
    particlesRef.current = [...particlesRef.current, ...next];
  }, []);

  const resetBoardState = useCallback((nextStatus: GameStatus) => {
    const freshSnake = INITIAL_SNAKE.map((p) => ({ ...p }));
    prevSnakeRef.current = freshSnake.map((p) => ({ ...p }));
    snakeRef.current = freshSnake;
    foodRef.current = generateFood(freshSnake);
    directionRef.current = INITIAL_DIRECTION;
    inputQueueRef.current = [];
    particlesRef.current = [];
    eatFlashTimeRef.current = 0;
    scoreRef.current = 0;
    foodCountRef.current = 0;
    pausedProgressRef.current = 1;
    lastTickTimeRef.current = performance.now();

    statusRef.current = nextStatus;
    setStatus(nextStatus);
    setScore(0);
    setFoodCount(0);
    setIsNewHighScore(false);
  }, []);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    resetBoardState('PLAYING');
    soundEngine.playStart();
  }, [resetBoardState]);

  const pauseGame = useCallback(() => {
    if (statusRef.current !== 'PLAYING') return;
    const interval = calculateTickInterval(scoreRef.current, difficultyRef.current);
    const elapsed = performance.now() - lastTickTimeRef.current;
    pausedProgressRef.current = Math.min(1, Math.max(0, elapsed / interval));
    statusRef.current = 'PAUSED';
    setStatus('PAUSED');
    soundEngine.playToggle();
  }, []);

  const resumeGame = useCallback(() => {
    if (statusRef.current !== 'PAUSED') return;
    soundEngine.unlock();
    const interval = calculateTickInterval(scoreRef.current, difficultyRef.current);
    lastTickTimeRef.current = performance.now() - pausedProgressRef.current * interval;
    statusRef.current = 'PLAYING';
    setStatus('PLAYING');
    soundEngine.playToggle();
  }, []);

  const restartGame = useCallback(() => {
    soundEngine.unlock();
    resetBoardState('PLAYING');
    soundEngine.playStart();
  }, [resetBoardState]);

  const setDifficulty = useCallback(
    (nextDifficulty: Difficulty) => {
      difficultyRef.current = nextDifficulty;
      setDifficultyState(nextDifficulty);
      try {
        localStorage.setItem(DIFFICULTY_STORAGE_KEY, nextDifficulty);
      } catch {
        // Ignore storage write errors
      }
      if (statusRef.current !== 'IDLE') {
        resetBoardState('IDLE');
      }
    },
    [resetBoardState]
  );

  const toggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.unlock();
        soundEngine.playToggle();
      }
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const queueDirection = useCallback((nextDir: Direction) => {
    if (statusRef.current !== 'PLAYING') return;
    const queue = inputQueueRef.current;
    const lastPlanned = queue.length > 0 ? queue[queue.length - 1] : directionRef.current;

    if (nextDir === lastPlanned || nextDir === OPPOSITE_DIRECTION[lastPlanned]) {
      return;
    }

    if (queue.length < 2) {
      queue.push(nextDir);
    }
  }, []);

  // Keyboard navigation (Arrows, WASD, Space/P pause, Enter start, R restart)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const key = e.key.toLowerCase();

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }

      if (e.key === 'ArrowUp' || key === 'w') {
        queueDirection('UP');
        return;
      }
      if (e.key === 'ArrowDown' || key === 's') {
        queueDirection('DOWN');
        return;
      }
      if (e.key === 'ArrowLeft' || key === 'a') {
        queueDirection('LEFT');
        return;
      }
      if (e.key === 'ArrowRight' || key === 'd') {
        queueDirection('RIGHT');
        return;
      }

      if (e.key === ' ' || key === 'p') {
        if (statusRef.current === 'IDLE' || statusRef.current === 'GAME_OVER') {
          startGame();
        } else if (statusRef.current === 'PLAYING') {
          pauseGame();
        } else if (statusRef.current === 'PAUSED') {
          resumeGame();
        }
        return;
      }

      if (e.key === 'Enter') {
        if (statusRef.current === 'IDLE' || statusRef.current === 'GAME_OVER') {
          startGame();
        } else if (statusRef.current === 'PAUSED') {
          resumeGame();
        }
        return;
      }

      if (key === 'r' && statusRef.current !== 'IDLE') {
        restartGame();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pauseGame, queueDirection, restartGame, resumeGame, startGame]);

  const stepSimulation = useCallback(
    (now: number, dtSeconds: number): RenderSnapshot => {
      // Update active particles
      if (particlesRef.current.length > 0) {
        particlesRef.current = particlesRef.current
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dtSeconds,
            y: p.y + p.vy * dtSeconds,
            life: p.life - dtSeconds / p.maxLife,
          }))
          .filter((p) => p.life > 0);
      }

      const currentStatus = statusRef.current;

      if (currentStatus !== 'PLAYING') {
        return {
          prevSnake: prevSnakeRef.current,
          snake: snakeRef.current,
          food: foodRef.current,
          direction: directionRef.current,
          progress: currentStatus === 'PAUSED' ? pausedProgressRef.current : 1,
          particles: particlesRef.current,
          eatFlashTime: eatFlashTimeRef.current,
        };
      }

      const tickInterval = calculateTickInterval(scoreRef.current, difficultyRef.current);
      let elapsed = now - lastTickTimeRef.current;

      // Prevent large jumps if browser tab was backgrounded
      if (elapsed > tickInterval * 3) {
        lastTickTimeRef.current = now - tickInterval;
        elapsed = tickInterval;
      }

      if (elapsed >= tickInterval) {
        lastTickTimeRef.current += tickInterval;
        if (now - lastTickTimeRef.current >= tickInterval) {
          lastTickTimeRef.current = now;
        }

        if (inputQueueRef.current.length > 0) {
          directionRef.current = inputQueueRef.current.shift()!;
        }

        const currentSnake = snakeRef.current;
        const head = currentSnake[0];
        const vec = DIRECTION_VECTORS[directionRef.current];
        const nextHead: Point = { x: head.x + vec.x, y: head.y + vec.y };

        const hitWall =
          nextHead.x < 0 ||
          nextHead.x >= GRID_SIZE ||
          nextHead.y < 0 ||
          nextHead.y >= GRID_SIZE;

        const willEat = nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;

        // Moving onto the tail cell is safe unless the snake is growing on this tick
        const bodyToCheck = willEat ? currentSnake : currentSnake.slice(0, -1);
        const hitSelf = bodyToCheck.some(
          (segment) => segment.x === nextHead.x && segment.y === nextHead.y
        );

        if (hitWall || hitSelf) {
          statusRef.current = 'GAME_OVER';
          setStatus('GAME_OVER');
          setCrashShakeKey((k) => k + 1);
          spawnParticles(head, '#FF4D6D', 14);
          soundEngine.playGameOver();

          return {
            prevSnake: prevSnakeRef.current,
            snake: snakeRef.current,
            food: foodRef.current,
            direction: directionRef.current,
            progress: 1,
            particles: particlesRef.current,
            eatFlashTime: eatFlashTimeRef.current,
          };
        }

        prevSnakeRef.current = currentSnake.map((p) => ({ ...p }));

        const nextSnake = [nextHead, ...currentSnake];
        if (!willEat) {
          nextSnake.pop();
        } else {
          const nextFoodCount = foodCountRef.current + 1;
          const nextScore = scoreRef.current + POINTS_PER_FOOD;
          foodCountRef.current = nextFoodCount;
          scoreRef.current = nextScore;
          setFoodCount(nextFoodCount);
          setScore(nextScore);

          if (nextScore > highScoreRef.current) {
            highScoreRef.current = nextScore;
            setHighScore(nextScore);
            setIsNewHighScore(true);
            try {
              localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(nextScore));
            } catch {
              // Ignore storage write errors
            }
          }

          spawnParticles(foodRef.current, '#22FF66', 12);
          eatFlashTimeRef.current = now;
          foodRef.current = generateFood(nextSnake);
          soundEngine.playEat(nextFoodCount);
        }

        snakeRef.current = nextSnake;
      }

      const nextInterval = calculateTickInterval(scoreRef.current, difficultyRef.current);
      const progress = Math.min(1, Math.max(0, (now - lastTickTimeRef.current) / nextInterval));

      return {
        prevSnake: prevSnakeRef.current,
        snake: snakeRef.current,
        food: foodRef.current,
        direction: directionRef.current,
        progress,
        particles: particlesRef.current,
        eatFlashTime: eatFlashTimeRef.current,
      };
    },
    [spawnParticles]
  );

  const speedMultiplier = calculateSpeedMultiplier(score, difficulty);
  const currentTickMs = calculateTickInterval(score, difficulty);

  return {
    status,
    score,
    highScore,
    foodCount,
    difficulty,
    soundEnabled,
    isNewHighScore,
    crashShakeKey,
    speedMultiplier,
    currentTickMs,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    setDifficulty,
    toggleSound,
    queueDirection,
    stepSimulation,
  };
}
