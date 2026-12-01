import React from 'react';

export function InteractiveMotionBackground({ mealPeriod = 'almoco' }) {
  const isDinner = mealPeriod === 'jantar';

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none transition-colors duration-500"
      style={{ backgroundColor: 'var(--bg-page)' }}
    >
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: isDinner
            ? 'linear-gradient(160deg, #E9E5DD 0%, #DFDBD2 50%, #D3CCC0 100%)'
            : 'linear-gradient(160deg, #F8F7F4 0%, #F1EFE9 50%, #E7E3DA 100%)'
        }}
      />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(110, 114, 122, 0.04) 0px, rgba(110, 114, 122, 0.04) 1px, transparent 1px, transparent 4px)'
        }}
      />
    </div>
  );
}
