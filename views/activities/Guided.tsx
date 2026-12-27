import { useAdvance } from '../../components/useAdvance';
import { Walkthrough } from '../../components/Walkthrough';
import React, { useMemo, useState } from 'react';
import type { Activity } from '../../core/lessons';
import { applyMove, fromNumber, toNumber, planOperation, type Board } from '../../core/abacus';
import { createTracker, movesToSet, track } from '../../core/tracker';
import { explainStep, formatProblem, placeName } from '../../core/explain';
import { fill } from '../../i18n';
import { useApp } from '../../AppContext';
import { Abacus } from '../../components/Abacus';
import { Bubble } from '../../components/Bubble';
import { ToolButton, Toolbar } from '../../components/ui';
import { ContinueButton, type ActivityProps } from './shared';
import { useBoard } from './useBoard';

type Guided = Extract<Activity, { type: 'guided' }>;

// Penko walks through a problem one digit step at a time; the glowing beads show each move
const Guided: React.FC<ActivityProps<Guided>> = ({ activity, onDone }) => {
  const { t, settings } = useApp();
  const unitRod = activity.rods - 1;
  const start = useMemo(() => fromNumber(activity.start, activity.rods), [activity]);

  // All digit steps of all terms, in order
  const steps = useMemo(() => {
    let board: Board = start;
    return activity.terms.flatMap(term => {
      const planned = planOperation(board, term.op, term.value, unitRod);
      if (planned.length) board = planned[planned.length - 1].after;
      return planned;
    });
  }, [activity, start, unitRod]);

  const [index, setIndex] = useState(0);
  const { board, history, set, undo, reset, canUndo } = useBoard(start);
  const [slips, setSlips] = useState(0);
  const finished = index >= steps.length;
  const step = steps[Math.min(index, steps.length - 1)];
  const tracker = useMemo(() => createTracker(step.before, step.moves), [step]);
  const state = finished ? { status: 'done' as const } : track(tracker, board);

  // Use the last valid position, even if the learner used a different bead order.
  const checkpoint = state.status === 'off-track'
    ? [...history].reverse().find(previous => track(tracker, previous).status === 'on-track')
    : undefined;
  const hint = checkpoint ? movesToSet(board, checkpoint)[0] : state.status === 'on-track' ? state.next : null;
  const advancing = !finished && state.status === 'done';

  const next = () => {
    reset(board);
    setIndex(i => i + 1);
  };
  const manual = useAdvance(advancing, next, 450);

  const change = (next: Board) => {
    if (finished || advancing) return;
    set(next);
    if (track(tracker, next).status === 'off-track') setSlips(s => s + 1);
  };

  const answer = activity.terms.reduce((sum, term) => (term.op === '+' ? sum + term.value : sum - term.value), activity.start);

  return (
    <div className="space-y-5">
      <p className="text-center font-extrabold text-3xl sm:text-4xl tabular">{formatProblem(activity.start, activity.terms)}</p>
      <Bubble tone={finished || advancing ? 'good' : state.status === 'off-track' ? 'bad' : 'plain'} pose={finished ? 'jump' : 'talk'}>
        {finished ? fill(t.activity.guidedDone, { answer })
          : advancing ? t.common.correct
          : checkpoint ? fill(t.activity.offTrackGuided, { n: toNumber(checkpoint) })
          : explainStep(t, step, unitRod)}
        {hint && (
          <span className="block mt-1 font-bold tabular">
            {placeName(t, hint.rod, unitRod)} · {board[hint.rod]} → {applyMove(board, hint)[hint.rod]}
          </span>
        )}
      </Bubble>
      {manual ? <ContinueButton onClick={next} /> : finished ? <ContinueButton onClick={() => onDone(slips)} /> : (
        <Toolbar>
          {checkpoint && (
            <ToolButton className="text-shu" onClick={() => reset(checkpoint)}>
              {fill(t.activity.setBack, { n: toNumber(checkpoint) })}
            </ToolButton>
          )}
          {!advancing && <Walkthrough start={activity.start} terms={activity.terms} rods={activity.rods} />}
          <ToolButton onClick={undo} disabled={!canUndo || advancing}>{t.common.undo}</ToolButton>
          <ToolButton onClick={() => reset(step.before)} disabled={!canUndo || advancing}>{t.common.restart}</ToolButton>
        </Toolbar>
      )}
      <Abacus board={board} onChange={change} unitRod={unitRod} showValues={settings.showRodValues}
        hint={hint} readOnly={finished} />
    </div>
  );
};

export default Guided;
