import React from 'react';
import { UNITS } from '../core/course';
import { lessonsIn } from '../core/lessons';
import { useProgress } from '../core/progress';

// A painted landscape on the scroll. Each completed unit brings one tree
// into bloom. The stamp rows below provide the same information in text.
export const DojoGarden = () => {
  const { lessonDone } = useProgress();
  return (
    <svg aria-hidden="true" viewBox="0 0 720 132" className="w-full bg-paper">
      <circle cx="525" cy="45" r="32" className="fill-shu dark:fill-gold" />
      <path d="M0 80L120 40 180 68 260 46 320 63 405 12 425 12 500 61 585 80 680 37 720 52V132H0Z" className="fill-muted/30" />
      <path d="M358 40L405 12H425L472 43 432 27 424 36 412 25 389 41 393 30Z" className="fill-surface" />
      <path d="M0 61Q115 44 228 89T484 92T720 69V132H0Z" className="fill-gold/30" />
      <path d="M0 97Q94 61 216 99T500 100T720 90V132H0Z" className="fill-wood/60" />
      <path d="M0 118Q130 80 296 116T720 103V132H0Z" className="fill-wood-dark" />
      <path d="M124 24q7-3 12 3 4-7 11-6m11-9q6-2 9 3 4-6 10-5m-19 21q4-1 7 3 2-5 6-5" fill="none" strokeWidth="2" className="stroke-muted" />
      <path d="M15 35h72m-42 7h68m435-4h82m-57-6h76M270 55h93" className="stroke-surface" strokeWidth="5" strokeLinecap="round" />
      {UNITS.map((unit, i) => {
        const done = lessonsIn(unit.id).every(l => lessonDone(l.id));
        return (
          <g key={unit.id} transform={`translate(${40 + i * 80} ${[114,108,107,115,124,128,124,118,112][i]}) scale(${i % 2 ? .82 : 1})`}>
            <path d="M0 0L-3 -22 8 -42M-3 -19L-20 -35M1 -28L19 -34" strokeWidth="5" fill="none" strokeLinecap="round" className="stroke-wood-dark" />
            <g className={done ? 'fill-shu' : 'fill-muted/40'}>
              <ellipse cx="-15" cy="-36" rx="19" ry="12" />
              <ellipse cx="15" cy="-39" rx="20" ry="13" />
              <ellipse cx="1" cy="-51" rx="22" ry="14" />
            </g>
            {done && [[-21,-36],[-7,-50],[5,-56],[16,-42],[6,-33],[27,-38]].map(([x,y]) =>
              <circle key={x} cx={x} cy={y} r="3" fill="#ffdbb6" />)}
          </g>
        );
      })}
    </svg>
  );
};
