import React from 'react';

export const TeamLogo = ({ team, size = 32, style = {}, className = '', fallback = '🛡️' }) => {
  if (!team) return <span>{fallback}</span>;
  if (team.logoUrl) {
    return (
      <img
        src={team.logoUrl}
        alt={team.name || 'Logo'}
        style={{
          width: typeof size === 'number' ? `${size}px` : size,
          height: typeof size === 'number' ? `${size}px` : size,
          borderRadius: 'inherit',
          objectFit: 'cover',
          display: 'block',
          ...style
        }}
        className={className}
      />
    );
  }
  return <span style={style} className={className}>{team.logoText || fallback}</span>;
};
