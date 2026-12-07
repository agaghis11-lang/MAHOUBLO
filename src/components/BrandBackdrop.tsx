import React from 'react';

export const BrandBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#f6f8fa]"
    >
      {/* Clean top architectural accent wash */}
      <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-teal-900/[0.045] via-teal-800/[0.015] to-transparent" />

      {/* Subtle precision dot grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #0f172a 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
};
