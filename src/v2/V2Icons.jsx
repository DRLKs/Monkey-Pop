import React from 'react';

const baseProps = (size, className) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: className ? `v2-svg-icon ${className}` : 'v2-svg-icon',
  'aria-hidden': 'true'
});

export function HeartIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path
        d="M12 20.5s-7.5-4.7-9.2-8.9C1.6 8.6 3.5 5 7 5c2 0 3.6 1.1 5 2.8C13.4 6.1 15 5 17 5c3.5 0 5.4 3.6 4.2 6.6-1.7 4.2-9.2 8.9-9.2 8.9z"
        fill="currentColor"
        fillOpacity="0.22"
      />
    </svg>
  );
}

export function CoinIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" />
      <circle cx="12" cy="12" r="5.5" strokeWidth="1.5" />
      <path d="M12 8.5v7M10.2 10.3c0-.8.8-1.3 1.8-1.3s1.8.5 1.8 1.3-.8 1.2-1.8 1.4-1.8.7-1.8 1.5.8 1.3 1.8 1.3 1.8-.5 1.8-1.3" strokeWidth="1.5" />
    </svg>
  );
}

export function WaveIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M2 10c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 6 0" />
      <path d="M2 15.5c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 6 0" />
    </svg>
  );
}

export function TrophyIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="currentColor" fillOpacity="0.18" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3" />
      <path d="M17 6h3v2a3 3 0 0 1-3 3" />
      <path d="M12 14v4" />
      <path d="M8 20h8" />
      <path d="M9.5 18h5" />
    </svg>
  );
}

export function PlayIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="6,4 20,12 6,20" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

export function PauseIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" fillOpacity="0.25" />
      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

export function SpeedIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="3,6 11,12 3,18" fill="currentColor" fillOpacity="0.2" />
      <polygon points="12,6 20,12 12,18" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

export function VolumeOnIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="currentColor" fillOpacity="0.2" />
      <path d="M17.5 8.5a5 5 0 0 1 0 7" />
      <path d="M20 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

export function VolumeOffIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="currentColor" fillOpacity="0.18" />
      <path d="M17 9l5 6" />
      <path d="M22 9l-5 6" />
    </svg>
  );
}

export function RestartIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

export function BackIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function SwitchIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 8h15" />
      <path d="M15 4l4 4-4 4" />
      <path d="M20 16H5" />
      <path d="M9 12l-4 4 4 4" />
    </svg>
  );
}

export function UpgradeIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
      <path d="M7 19h10" />
    </svg>
  );
}

export function SellIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M20 12l-8 8-9-9V3h8l9 9z" fill="currentColor" fillOpacity="0.14" />
      <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function BookIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22V5.5z" fill="currentColor" fillOpacity="0.14" />
      <path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5a2.5 2.5 0 0 1 2.5 2V5.5z" fill="currentColor" fillOpacity="0.14" />
    </svg>
  );
}

export function TargetIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function StarIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon
        points="12,3 14.9,8.8 21.2,9.7 16.6,14.2 17.7,20.5 12,17.5 6.3,20.5 7.4,14.2 2.8,9.7 9.1,8.8"
        fill="currentColor"
        fillOpacity="0.24"
      />
    </svg>
  );
}

export function MonkeyIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="4.5" cy="11.5" r="2.5" />
      <circle cx="19.5" cy="11.5" r="2.5" />
      <circle cx="12" cy="12" r="6.8" fill="currentColor" fillOpacity="0.16" />
      <ellipse cx="12" cy="14.2" rx="4.2" ry="3" />
      <circle cx="9.8" cy="10.2" r="0.9" fill="currentColor" />
      <circle cx="14.2" cy="10.2" r="0.9" fill="currentColor" />
      <path d="M10.4 15.2c.9.7 2.3.7 3.2 0" />
    </svg>
  );
}

export function CloseIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function InfinityIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M18.2 9a3.5 3.5 0 0 1 0 6c-2.6 0-4.7-6-7.4-6a3.5 3.5 0 1 0 0 6c2.7 0 4.8-6 7.4-6z" />
    </svg>
  );
}

export function BalloonIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <ellipse cx="12" cy="9.5" rx="6" ry="7.2" fill="currentColor" fillOpacity="0.2" />
      <path d="M12 16.8l-1.4 1.6h2.8L12 16.8z" fill="currentColor" />
      <path d="M12 18.4c0 1.4.8 2.2.8 3.1" />
    </svg>
  );
}

export function CheckIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function SparkleIcon({ size = 16, className = '' }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}
