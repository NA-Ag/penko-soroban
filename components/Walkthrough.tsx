import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { fromNumber, planOperation, stepStates, toNumber } from '../core/abacus';
import { explainStep, placeName } from '../core/explain';
import type { Term } from '../core/problems';
import { fill } from '../i18n';
import { Abacus } from './Abacus';
import { Bubble } from './Bubble';
import { Button, ToolButton } from './ui';

// Each frame is the board just before a single physical move. The last
// frame shows the answer. Keep this board independent of the learner's.
export const Walkthrough = ({ start = 0, terms, rods, onOpen }: {
  start?: number; terms: readonly Term[]; rods: number; onOpen?: () => void;
}) => {
  const { t } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const [position, setPosition] = useState<number | null>(null);
  const frames = useMemo(() => {
    let board = fromNumber(start, rods);
    return terms.flatMap(term => {
      const expression = `${toNumber(board)} ${term.op === '-' ? '−' : '+'} ${term.value}`;
      return planOperation(board, term.op, term.value).flatMap(step => {
        const states = stepStates(step);
        board = step.after;
        return step.moves.map((move, i) => ({ step, move, expression, before: states[i], after: states[i + 1] }));
      });
    });
  }, [terms, start, rods]);
  const i = position ?? 0;
  const frame = frames[i];
  const last = frames[frames.length - 1];
  if (!last) return null;
  return (
    <>
      <ToolButton onClick={() => { onOpen?.(); setPosition(0); dialog.current?.showModal(); }}>{t.coach.why}</ToolButton>
      <dialog ref={dialog} aria-label={t.coach.why} onClose={() => setPosition(null)}
        className="rounded-2xl border border-line bg-paper text-ink w-[min(94vw,36rem)] p-4 sm:p-6 backdrop:bg-black/60">
        {position !== null && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-lg">{t.coach.why}</h2>
              <ToolButton onClick={() => dialog.current?.close()}>{t.common.close}</ToolButton>
            </div>
            <Bubble tone={frame ? 'plain' : 'good'} pose={frame ? 'talk' : 'jump'}>
              {frame ? <>
                <strong className="block">{frame.expression}</strong>
                {explainStep(t, frame.step, rods - 1)}
                <strong className="block">{placeName(t, frame.move.rod, rods - 1)} · {frame.before[frame.move.rod]} → {frame.after[frame.move.rod]}</strong>
              </> : fill(t.activity.guidedDone, { answer: toNumber(last.after) })}
            </Bubble>
            <div className="flex flex-wrap gap-2 justify-center items-center">
              <Button variant="quiet" disabled={!i} onClick={() => setPosition(i - 1)}>{t.nav.back}</Button>
              <span className="tabular">{i} / {frames.length}</span>
              <Button onClick={() => setPosition(frame ? i + 1 : 0)}>{frame ? t.common.next : t.common.again}</Button>
            </div>
            <Abacus board={frame?.before ?? last.after} hint={frame?.move} readOnly showValues />
          </div>
        )}
      </dialog>
    </>
  );
};
