import React from 'react';
import { Penko } from './Penko';

// Seasons of the Japanese landscape, using the device calendar only.
const Branch = () => {
  const season = Math.floor(((new Date().getMonth() + 1) % 12) / 3);
  const colour = ['#b6cbda', '#e8a6ac', '#749569', '#d87832'][season];
  return (
    <g>
      <path d="M0 57Q25 44 45 25L75 18M30 39L34 16M42 28L58 35M18 47L12 24" className="stroke-wood" strokeWidth="3" fill="none" />
      {[[18,32],[32,20],[29,37],[48,24],[57,33],[68,20],[42,14],[12,47]].map(([x,y]) =>
        <g key={x} transform={`translate(${x} ${y}) rotate(${x * 5})`} fill={colour}>
          {season === 0 ? <circle r="3" /> : season === 1 ?
            [0,72,144,216,288].map(a => <ellipse key={a} cy="-3" rx="2.5" ry="4" transform={`rotate(${a})`} />)
            : <path d="M-8 0Q0 -10 8 0Q0 8 -8 0" />}
        </g>
      )}
    </g>
  );
};

// Round paper window behind Penko. The sky follows the reader's theme.
export const DojoWindow = ({ celebrating = false }) => (
  <div aria-hidden="true" className="relative shrink-0 w-36 sm:w-48 aspect-square mx-auto">
    <div className="absolute inset-x-[6%] top-0 aspect-square rounded-full border-4 border-wood-dark overflow-hidden bg-paper ring-1 ring-gold/60 ring-offset-2 ring-offset-surface">
      <svg viewBox="0 0 160 160" className="w-full">
        <circle cx="100" cy="44" r="21" className="fill-shu dark:fill-gold" />
        <path d="M5 58h70m-49-6h30m43-2h55m-39-6h24" strokeWidth="4" strokeLinecap="round" className="stroke-surface" />
        <path d="M0 95L27 75 40 69 62 41 74 41 98 70 134 90 160 77V160H0Z" className="fill-muted/40" />
        <path d="M47 60L62 41H74L90 60 76 53 72 60 65 51 55 59 57 54Z" className="fill-surface" />
        <path d="M0 84Q32 86 72 112Q125 71 160 80V160H0Z" className="fill-gold/40" />
        <path d="M0 93Q40 99 85 127L160 99V160H0Z" className="fill-wood" />
        <Branch />
        <path d="M25 0V160M135 0V160M0 71H160M0 100H160" strokeWidth="3" className="stroke-wood-dark" />
      </svg>
    </div>
    <div className="absolute inset-x-0 bottom-0 h-[6%] bg-wood border-b-4 border-wood-dark rounded-sm" />
    <Penko pose={celebrating ? 'jump' : 'talk'} size={112} className="absolute bottom-[5%] left-[20%] w-3/5 h-auto" />
  </div>
);
