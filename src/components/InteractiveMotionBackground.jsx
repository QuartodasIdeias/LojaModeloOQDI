import React, { useEffect, useState } from 'react';

export function InteractiveMotionBackground() {
  const [mouseOffset, setMouseOffset] = useState({ x: 50, y: 20 });

  useEffect(() => {
    const handleMouse = (e) => {
      const nx = Math.round((e.clientX / window.innerWidth) * 100);
      const ny = Math.round((e.clientY / window.innerHeight) * 100);
      setMouseOffset({ x: nx, y: ny });
    };
    window.addEventListener('mousemove', handleMouse, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouse);
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#EAE7E0]">
      {/* Base arquitetônica: cinza metálico acetinado com reflexos sutis de madeira nobre */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(160deg, #F4F2ED 0%, #EAE6DE 42%, #DFDBD2 78%, #D6CFC4 100%)'
        }}
      />

      {/* Reflexo metálico suave acompanhando o cursor */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out"
        style={{
          background: `radial-gradient(circle 680px at ${mouseOffset.x}% ${mouseOffset.y}%, rgba(255, 255, 255, 0.55), transparent 65%), radial-gradient(circle 520px at 88% 12%, rgba(139, 90, 43, 0.08), transparent 60%), radial-gradient(circle 540px at 10% 88%, rgba(75, 78, 84, 0.08), transparent 60%)`
        }}
      />

      {/* Linhas finas de aço escovado */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, rgba(110, 114, 122, 0.04) 0px, rgba(110, 114, 122, 0.04) 1px, transparent 1px, transparent 4px)'
        }}
      />
    </div>
  );
}
