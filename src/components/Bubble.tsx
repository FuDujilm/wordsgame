'use client';

import clsx from 'clsx';

interface BubbleProps {
  text: string;
  color: string;
  isSelected: boolean;
  isMatched: boolean;
  onClick: () => void;
}

export function Bubble({ text, color, isSelected, isMatched, onClick }: BubbleProps) {
  // If matched, we can hide it or keep the space
  // User requirement: "matched -> bubble disappears"
  if (isMatched) return <div className="w-full h-full" />; // Invisible placeholder to keep grid layout

  return (
    <button
      onClick={onClick}
      className={clsx(
        "relative w-full h-full rounded-full flex items-center justify-center transition-all duration-300",
        "shadow-[inset_-10px_-10px_20px_rgba(0,0,0,0.2),inset_10px_10px_20px_rgba(255,255,255,0.4),5px_5px_15px_rgba(0,0,0,0.2)]",
        isSelected ? "scale-110 ring-2 sm:ring-4 ring-yellow-300 z-10" : "active:scale-95",
        "p-1 sm:p-2 overflow-hidden"
      )}
      style={{ backgroundColor: color }}
    >
      {/* 3D Shine effect */}
      <div className="absolute top-[15%] left-[15%] w-[25%] h-[12%] bg-white rounded-full opacity-60 rotate-[-45deg] blur-[1px]" />
      
      <span className={clsx(
        "z-10 select-none font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] sm:drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] text-center leading-none break-words px-0.5",
        // Dynamic font size based on length
        text.length > 8 ? "text-[0.7rem] sm:text-base" : text.length > 4 ? "text-sm sm:text-2xl" : "text-xl sm:text-4xl"
      )}>
        {text}
      </span>
    </button>
  );
}
