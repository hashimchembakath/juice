import React from 'react';

export default function Logo({ size = 'md' }) {
  const iconDim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} rounded-2xl flex items-center justify-center relative overflow-hidden shadow-md`}
        style={{
          background: 'linear-gradient(135deg, #65D01E 0%, #FACC15 55%, #FF7A1A 100%)',
          boxShadow: '0 8px 20px -6px rgba(101, 208, 30, 0.55), inset 0 1.5px 1px rgba(255,255,255,0.8)',
        }}
      >
        <svg viewBox="0 0 36 36" className="w-6 h-6 text-white drop-shadow" fill="none">
          <path
            d="M18 5C18 5 9 15.2 9 21.5C9 26.47 13.03 30.5 18 30.5C22.97 30.5 27 26.47 27 21.5C27 15.2 18 5 18 5Z"
            fill="rgba(255,255,255,0.28)"
            stroke="white"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 22.5C14.5 24.5 16 26 18 26"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M21 7.5C23.5 5.5 27 6 27.5 8.5C25 10 22 9.5 21 7.5Z"
            fill="#ECFCCB"
          />
        </svg>
      </div>
      <div className="leading-none">
        <span className={`font-display font-black tracking-tight text-emerald-950 ${textClass}`}>
          JUIC<span className="text-orange-500">EEE</span>
        </span>
        <span className="block text-[9px] font-bold tracking-[0.22em] text-emerald-800/70 uppercase mt-0.5">
          Fresh Bar
        </span>
      </div>
    </div>
  );
}
