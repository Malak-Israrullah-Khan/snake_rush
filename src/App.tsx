import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameBoard } from './components/GameBoard';
import { TouchControls } from './components/TouchControls';
import { DIFFICULTY_CONFIGS } from './constants/gameConfig';
import { useSnakeGame } from './hooks/useSnakeGame';
import { Difficulty } from './types/game';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

const STATUS_LABELS = {
  IDLE: 'Ready',
  PLAYING: 'Playing',
  PAUSED: 'Paused',
  GAME_OVER: 'Game Over',
} as const;

export default function App() {
  const {
    status,
    score,
    highScore,
    foodCount,
    difficulty,
    soundEnabled,
    isNewHighScore,
    crashShakeKey,
    speedMultiplier,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    setDifficulty,
    toggleSound,
    queueDirection,
    stepSimulation,
  } = useSnakeGame();

  const canStart = status === 'IDLE' || status === 'GAME_OVER';
  const canPause = status === 'PLAYING';
  const canResume = status === 'PAUSED';
  const canRestart = status !== 'IDLE';

  return (
    <div className="min-h-screen bg-[#080C0A] text-[#ECFDF5] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#19261F] bg-[#0B100D]/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Snake <span className="text-[#22FF66]">Rush</span>
          </a>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-[#8BA396]">
            <a href="#arena" className="hover:text-[#ECFDF5] transition-colors whitespace-nowrap shrink-0">
              Arena
            </a>
            <a href="#controls" className="hover:text-[#ECFDF5] transition-colors whitespace-nowrap shrink-0">
              Controls
            </a>
            <a href="#how-to-play" className="hover:text-[#ECFDF5] transition-colors whitespace-nowrap shrink-0">
              How to Play
            </a>
          </nav>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-pressed={soundEnabled}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#213329] bg-[#111915] text-xs font-medium text-[#D6EDE0] hover:border-[#22FF66]/50 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#22FF66]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#6E8578]" />
            )}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_320px] justify-center items-start gap-6 lg:gap-8">
          {/* Left Column: HUD + Game Board + Mobile Touch Pad */}
          <section id="arena" className="flex flex-col gap-4">
            {/* Live Scoreboard Strip */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#1B2A22] bg-[#0F1612] px-4 py-3.5">
              <div>
                <p className="text-xs text-[#8BA396] mb-0.5">Score</p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-white leading-none">
                  {score}
                </p>
              </div>

              <div className="border-l border-[#1B2A22] pl-3 sm:pl-4">
                <p className="text-xs text-[#8BA396] flex items-center gap-1.5 mb-0.5">
                  <Trophy className="w-3.5 h-3.5 text-[#22FF66]" />
                  <span>Best</span>
                </p>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#22FF66] leading-none">
                  {highScore}
                </p>
              </div>

              <div className="border-l border-[#1B2A22] pl-3 sm:pl-4 flex flex-col justify-between">
                <p className="text-xs text-[#8BA396] mb-0.5">Speed</p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono tabular-nums text-lg sm:text-xl font-bold text-[#ECFDF5] leading-none">
                    {speedMultiplier}
                  </span>
                  <span className="text-xs font-medium text-[#8BA396] hidden sm:inline">
                    {STATUS_LABELS[status]}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Canvas Board */}
            <GameBoard
              status={status}
              score={score}
              highScore={highScore}
              foodCount={foodCount}
              isNewHighScore={isNewHighScore}
              crashShakeKey={crashShakeKey}
              stepSimulation={stepSimulation}
              onStart={startGame}
              onResume={resumeGame}
              onRestart={restartGame}
              onSwipeDirection={queueDirection}
            />

            {/* Mobile & Touch D-Pad (directly under board on smaller viewports) */}
            <div className="lg:hidden flex flex-col items-center pt-1 pb-2">
              <TouchControls
                disabled={status !== 'PLAYING'}
                onDirection={queueDirection}
              />
              <p className="mt-2.5 text-xs text-[#6E8578] text-center">
                Tap arrows or swipe on the board to steer
              </p>
            </div>
          </section>

          {/* Right Column: Controls, Difficulty, Touch Pad (desktop preview/tablet), Instructions */}
          <aside id="controls" className="flex flex-col gap-5">
            {/* Game Controls Panel */}
            <div className="rounded-2xl border border-[#1B2A22] bg-[#0F1612] p-5">
              <div className="flex items-center justify-between mb-4">
                <h1 className="font-display text-lg font-bold text-white">Game Controls</h1>
                <span className="text-xs font-medium text-[#8BA396]">
                  {STATUS_LABELS[status]} · {foodCount} eaten
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={startGame}
                  disabled={!canStart}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#22FF66] text-[#05140A] font-semibold text-sm hover:bg-[#4BFF82] active:scale-[0.98] transition-all cursor-pointer disabled:bg-[#192820] disabled:text-[#557061] disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start</span>
                </button>

                <button
                  type="button"
                  onClick={pauseGame}
                  disabled={!canPause}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#24372D] bg-[#141F19] text-[#ECFDF5] font-medium text-sm hover:border-[#22FF66]/50 hover:bg-[#19271F] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause</span>
                </button>

                <button
                  type="button"
                  onClick={resumeGame}
                  disabled={!canResume}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#24372D] bg-[#141F19] text-[#ECFDF5] font-medium text-sm hover:border-[#22FF66]/50 hover:bg-[#19271F] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume</span>
                </button>

                <button
                  type="button"
                  onClick={restartGame}
                  disabled={!canRestart}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#24372D] bg-[#141F19] text-[#ECFDF5] font-medium text-sm hover:border-[#22FF66]/50 hover:bg-[#19271F] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
              </div>
            </div>

            {/* Difficulty Selector */}
            <div className="rounded-2xl border border-[#1B2A22] bg-[#0F1612] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-bold text-white">Difficulty</h2>
                <span className="text-xs text-[#8BA396]">
                  {DIFFICULTY_CONFIGS[difficulty].label}
                </span>
              </div>

              <div
                role="group"
                aria-label="Difficulty level"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#090E0B] border border-[#19261F]"
              >
                {DIFFICULTIES.map((level) => {
                  const active = difficulty === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      aria-pressed={active}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66] ${
                        active
                          ? 'bg-[#22FF66] text-[#05140A] shadow-sm'
                          : 'text-[#8BA396] hover:text-[#ECFDF5] hover:bg-[#131D18]'
                      }`}
                    >
                      {DIFFICULTY_CONFIGS[level].label}
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-[#8BA396] leading-relaxed">
                {DIFFICULTY_CONFIGS[difficulty].description}.{' '}
                {status !== 'IDLE' && (
                  <span className="text-[#6E8578]">Changing level resets the current run.</span>
                )}
              </p>
            </div>

            {/* Desktop Touch Pad Option for touch-screen laptops / mouse testing */}
            <div className="hidden lg:flex flex-col items-center rounded-2xl border border-[#1B2A22] bg-[#0F1612] p-5">
              <div className="w-full flex items-center justify-between mb-3">
                <h2 className="font-display text-base font-bold text-white">On-Screen Pad</h2>
                <span className="text-xs text-[#6E8578]">Touch or Click</span>
              </div>
              <TouchControls
                disabled={status !== 'PLAYING'}
                onDirection={queueDirection}
              />
            </div>

            {/* Short How to Play Instructions */}
            <div
              id="how-to-play"
              className="rounded-2xl border border-[#1B2A22] bg-[#0F1612] p-5"
            >
              <h2 className="font-display text-base font-bold text-white mb-3">How to Play</h2>
              <ul className="space-y-2.5 text-sm text-[#9CB3A6] leading-relaxed">
                <li>
                  Steer using <span className="text-[#ECFDF5] font-medium">Arrow Keys</span> or{' '}
                  <span className="text-[#ECFDF5] font-medium">WASD</span> on desktop, or swipe and
                  use the touch pad on mobile.
                </li>
                <li>
                  Eat glowing orbs to grow longer and add{' '}
                  <span className="text-[#22FF66] font-mono font-semibold">+10</span> points per orb.
                </li>
                <li>
                  Your speed increases gradually as your score rises. Hitting any wall or your own
                  body ends the game.
                </li>
                <li>
                  Press <span className="font-mono text-xs text-[#ECFDF5]">Space</span> or{' '}
                  <span className="font-mono text-xs text-[#ECFDF5]">P</span> to pause or resume,
                  and <span className="font-mono text-xs text-[#ECFDF5]">R</span> to restart.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
