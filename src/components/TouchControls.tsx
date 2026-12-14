import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { Direction } from '../types/game';

interface TouchControlsProps {
  disabled: boolean;
  onDirection: (dir: Direction) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ disabled, onDirection }) => {
  const handlePointerDown = (dir: Direction) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!disabled) {
      onDirection(dir);
    }
  };

  const handleClick = (dir: Direction) => (e: React.MouseEvent<HTMLButtonElement>) => {
    // Keyboard activation (Enter / Space) fires click with detail === 0
    if (e.detail === 0 && !disabled) {
      onDirection(dir);
    }
  };

  const buttonClass =
    'flex items-center justify-center w-14 h-14 sm:w-12 sm:h-12 rounded-xl border border-[#23352C] bg-[#121A16] text-[#ECFDF5] hover:border-[#22FF66]/60 hover:text-[#22FF66] active:bg-[#22FF66]/20 active:border-[#22FF66] active:scale-95 transition-all select-none touch-manipulation cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22FF66]';

  return (
    <div className="flex flex-col items-center gap-2 select-none" aria-label="Touch directional pad">
      <button
        type="button"
        aria-label="Move Up"
        disabled={disabled}
        onPointerDown={handlePointerDown('UP')}
        onClick={handleClick('UP')}
        className={buttonClass}
      >
        <ChevronUp className="w-6 h-6" />
      </button>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Move Left"
          disabled={disabled}
          onPointerDown={handlePointerDown('LEFT')}
          onClick={handleClick('LEFT')}
          className={buttonClass}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Move Down"
          disabled={disabled}
          onPointerDown={handlePointerDown('DOWN')}
          onClick={handleClick('DOWN')}
          className={buttonClass}
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Move Right"
          disabled={disabled}
          onPointerDown={handlePointerDown('RIGHT')}
          onClick={handleClick('RIGHT')}
          className={buttonClass}
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
