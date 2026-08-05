import React from 'react';

interface TurnTimerProps {
  remainingMs: number;
  totalMs: number;
  size?: number;
}

export const TurnTimer: React.FC<TurnTimerProps> = ({ remainingMs, totalMs, size = 56 }) => {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const offset = circumference * (1 - progress);
  const isWarning = remainingMs <= 5000 && remainingMs > 0;
  const seconds = Math.ceil(remainingMs / 1000);

  return (
    <div className={`relative ${isWarning ? 'animate-pulse' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.15)" strokeWidth={4} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isWarning ? '#f43f5e' : 'var(--color-gold)'}
          strokeWidth={4}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-200 ease-linear"
        />
      </svg>
      <span
        className="font-display absolute inset-0 flex items-center justify-center text-xs font-black"
        style={{ color: isWarning ? '#fb7185' : 'var(--color-gold-light)' }}
      >
        {seconds}
      </span>
    </div>
  );
};
