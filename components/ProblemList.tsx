import React from 'react';
import { useApp } from '../AppContext';
import type { Term } from '../core/problems';

// A row on phones, the traditional column on bigger screens.
export const ProblemList: React.FC<{ terms: readonly Term[]; current?: number; hideAfterCurrent?: boolean }> = ({ terms, current = -1 }) => {
  const { t } = useApp();
  const operator = (i: number) => i === 0 ? '' : (terms[i].op === '+' ? t.access.plus : t.access.minus) + ' ';
  return (
    <div>
      <span role="status" className="sr-only">
        {terms[current] && `${operator(current)}${terms[current].value}`}
      </span>
      <ol className="flex flex-wrap items-baseline gap-x-1 sm:inline-flex sm:flex-col sm:items-end font-extrabold text-2xl sm:text-3xl tabular leading-snug">
        {terms.map((term, i) => (
          <li key={i} aria-current={i === current ? 'step' : undefined}
            className={`px-1.5 sm:px-3 rounded-lg transition-colors ${i === current ? 'bg-shu/10 text-shu underline underline-offset-4' : i < current ? 'text-muted' : ''}`}>
            <span className="inline-block sm:w-6 pr-1 sm:pr-0 text-left text-muted" aria-hidden="true">{i === 0 ? '' : term.op === '+' ? '+' : '−'}</span>
            <span className="sr-only">{operator(i)}</span>
            {term.value}
          </li>
        ))}
      </ol>
    </div>
  );
};
