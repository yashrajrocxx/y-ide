import React from 'react';

export const YrEmblem = ({ size = 26, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className}>
    <defs>
      <linearGradient id="yr-em-g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="hsl(var(--yr-accent))" />
        <stop offset="100%" stopColor="hsl(var(--yr-accent) / 0.75)" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="16" r="14" fill="url(#yr-em-g)" />
    {/* Stylized Y-IDE stroke */}
    <path
      d="M10 10 L16 18 L22 10 M16 18 V23"
      stroke="white"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
    <circle cx="23" cy="22" r="1.5" fill="white" />
  </svg>
);

export const YrWordmark = ({ className = '' }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <YrEmblem size={24} />
    <span className="yr-brand text-[17px] font-bold leading-none tracking-tight text-foreground">
      y-ide<span style={{ color: 'hsl(var(--yr-accent))' }}>.</span>
    </span>
  </div>
);

export default YrWordmark;
