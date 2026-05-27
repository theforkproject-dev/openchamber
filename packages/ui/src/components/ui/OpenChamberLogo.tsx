import React from 'react';

import attexaLogoSymbol from '@/assets/brand/attexa-logo-symbol.svg';

interface OpenChamberLogoProps {
  className?: string;
  width?: number;
  height?: number;
  isAnimated?: boolean;
}

export const OpenChamberLogo: React.FC<OpenChamberLogoProps> = ({
  className = '',
  width = 70,
  height = 70,
  isAnimated = false,
}) => {
  return (
    <img
      src={attexaLogoSymbol}
      width={width}
      height={height}
      className={className}
      alt="Attexa Workbench logo"
      draggable={false}
      style={{ width, height, objectFit: 'contain' }}
    />
  );
};
