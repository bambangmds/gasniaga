import React from 'react';

interface GasCylinderIconProps {
  color?: string;
  size?: number;
  className?: string;
}

export const GasCylinderIcon: React.FC<GasCylinderIconProps> = ({
  color = '#10B981',
  size = 28,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Handle collar */}
      <path
        d="M11.5 6.5C11.5 5.11929 12.6193 4 14 4H18C19.3807 4 20.5 5.11929 20.5 6.5V8.5H11.5V6.5Z"
        stroke={color}
        strokeWidth="2"
      />
      {/* Valve */}
      <rect x="14.5" y="6" width="3" height="2.5" rx="0.75" fill={color} />
      {/* Cylinder body */}
      <rect
        x="7"
        y="8.5"
        width="18"
        height="18"
        rx="6"
        fill={color}
        fillOpacity="0.14"
        stroke={color}
        strokeWidth="2"
      />
      {/* Center band */}
      <path d="M7.5 16.5H24.5" stroke={color} strokeWidth="1.5" strokeOpacity="0.55" />
      {/* Base ring */}
      <path d="M10 26.5V28.5H22V26.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};
