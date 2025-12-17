import React from 'react';

// Reusable green chat logo SVG
const LogoIcon = ({ className = '', ...props }) => (
  <svg
    viewBox="0 0 200 200"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="BaatCheet logo"
    {...props}
  >
    <defs>
      <linearGradient id="bc-grad1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#059669" stopOpacity="1" />
        <stop offset="100%" stopColor="#10b981" stopOpacity="1" />
      </linearGradient>
      <linearGradient id="bc-grad2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#34d399" stopOpacity="1" />
        <stop offset="100%" stopColor="#6ee7b7" stopOpacity="1" />
      </linearGradient>
      <filter id="bc-shadow" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.3" />
      </filter>
      <filter id="bc-glow">
        <feGaussianBlur stdDeviation="2" result="coloredBlur" />
        <feMerge>
          <feMergeNode in="coloredBlur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <circle cx="100" cy="100" r="95" fill="url(#bc-grad1)" filter="url(#bc-shadow)" />

    <path
      d="M 40 70 Q 30 70 30 80 L 30 110 Q 30 120 40 120 L 70 120 L 70 135 L 50 120 L 40 120 Q 30 120 30 110 L 30 80 Q 30 70 40 70 Z"
      fill="white"
      opacity="0.95"
      filter="url(#bc-glow)"
    />

    <path
      d="M 100 85 Q 90 85 90 95 L 90 115 Q 90 125 100 125 L 150 125 Q 160 125 160 115 L 160 95 Q 160 85 150 85 Z"
      fill="url(#bc-grad2)"
      opacity="0.9"
      filter="url(#bc-glow)"
    />

    <circle cx="50" cy="95" r="3" fill="#059669" opacity="0.8" />
    <circle cx="60" cy="95" r="3" fill="#059669" opacity="0.8" />

    <circle cx="115" cy="105" r="2.5" fill="white" opacity="0.8" />
    <circle cx="130" cy="105" r="2.5" fill="white" opacity="0.6" />
    <circle cx="145" cy="105" r="2.5" fill="white" opacity="0.4" />

    <g transform="translate(45, 55)">
      <circle cx="0" cy="0" r="1.5" fill="#fbbf24" opacity="0.9" />
      <line x1="-4" y1="0" x2="4" y2="0" stroke="#fbbf24" strokeWidth="1" opacity="0.7" />
      <line x1="0" y1="-4" x2="0" y2="4" stroke="#fbbf24" strokeWidth="1" opacity="0.7" />
    </g>

    <circle
      cx="100"
      cy="100"
      r="95"
      fill="none"
      stroke="url(#bc-grad2)"
      strokeWidth="2"
      opacity="0.4"
      strokeDasharray="8,4"
    />

    <circle
      cx="100"
      cy="100"
      r="98"
      fill="none"
      stroke="#10b981"
      strokeWidth="1.5"
      opacity="0"
      style={{ animation: 'bc-pulse 2s infinite' }}
    />

    <style>
      {`
        @keyframes bc-pulse {
          0% { r: 95; stroke-width: 2; opacity: 0.6; }
          50% { r: 105; stroke-width: 1; opacity: 0.3; }
          100% { r: 95; stroke-width: 2; opacity: 0; }
        }
        @keyframes bc-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        circle[cx="115"] { animation: bc-float 1.2s ease-in-out infinite; }
        circle[cx="130"] { animation: bc-float 1.2s ease-in-out infinite 0.2s; }
        circle[cx="145"] { animation: bc-float 1.2s ease-in-out infinite 0.4s; }
      `}
    </style>
  </svg>
);

export default LogoIcon;
