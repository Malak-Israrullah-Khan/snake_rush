import { Difficulty, DifficultyConfig, Direction, Point } from '../types/game';

export const GRID_SIZE = 20;
export const POINTS_PER_FOOD = 10;

export const HIGH_SCORE_STORAGE_KEY = 'snake_rush_high_score_v1';
export const SOUND_STORAGE_KEY = 'snake_rush_sound_enabled_v1';
export const DIFFICULTY_STORAGE_KEY = 'snake_rush_difficulty_v1';

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    baseIntervalMs: 165,
    minIntervalMs: 92,
    speedStepMs: 3.5,
    description: 'Relaxed pace with gentle acceleration',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    baseIntervalMs: 128,
    minIntervalMs: 68,
    speedStepMs: 3.5,
    description: 'Balanced classic arcade tempo',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    baseIntervalMs: 92,
    minIntervalMs: 48,
    speedStepMs: 3.0,
    description: 'High-reflex speed from the first bite',
  },
};

export const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

export const INITIAL_DIRECTION: Direction = 'RIGHT';

export const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

export const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export function calculateTickInterval(score: number, difficulty: Difficulty): number {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  const foodEaten = Math.floor(score / POINTS_PER_FOOD);
  const next = cfg.baseIntervalMs - foodEaten * cfg.speedStepMs;
  return Math.max(cfg.minIntervalMs, Math.round(next));
}

export function calculateSpeedMultiplier(score: number, difficulty: Difficulty): string {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  const currentMs = calculateTickInterval(score, difficulty);
  const ratio = cfg.baseIntervalMs / currentMs;
  return `${ratio.toFixed(1)}x`;
}
