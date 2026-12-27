import React, { useState } from 'react';
import { fill } from '../../i18n';
import { useApp } from '../../AppContext';
import type { Activity } from '../../core/lessons';
import { fromNumber, type Move } from '../../core/abacus';
import { movesToSet } from '../../core/tracker';
import { Abacus } from '../../components/Abacus';
import { Bubble } from '../../components/Bubble';
import { Button, ToolButton } from '../../components/ui';
import { ContinueButton, type ActivityProps } from './shared';

type Say = Extract<Activity, { type: 'say' }>;

// A learner-paced loop. Show the finger before the move, then keep it on
// the same bead through the slide so the learner can study both positions.
const sequence = [0, 1, 0, 5, 0];
const Fingers = () => {
  const { t } = useApp();
  const [frame, setFrame] = useState(0);
  const i = Math.floor(frame / 2);
  const moved = frame % 2;
  const move: Move = movesToSet([sequence[i]], [sequence[i + 1]])[0];
  const thumb = move.bead === 'earth' && move.delta > 0;
  return (
    <div className="text-center space-y-2">
      <p aria-live="polite" className="font-bold">
        {thumb ? t.coach.thumb : t.coach.index} · {sequence[i]} → {sequence[i + 1]}
      </p>
      <Abacus className="[&>svg]:!max-h-[36vh]" board={[sequence[i + moved]]} finger={move} hint={moved ? null : move} readOnly showValues />
      <ToolButton onClick={() => setFrame((frame + 1) % 8)}>
        {frame === 7 ? t.common.again : moved ? t.common.next : t.common.hint}
      </ToolButton>
    </div>
  );
};

const Say: React.FC<ActivityProps<Say>> = ({ activity, texts, onDone }) => {
  const { t } = useApp();
  const { board: example, tryValue } = activity;
  const [board, setBoard] = useState(() => example ? fromNumber(example.value, example.rods) : []);
  const interactive = tryValue !== undefined;
  const hint = interactive ? movesToSet(board, fromNumber(tryValue, board.length))[0] : null;
  return (
    <div className="space-y-4">
      <Bubble tone={interactive && !hint ? 'good' : 'plain'} pose={interactive && !hint ? 'jump' : 'talk'}>
        {texts[activity.text]}
        {interactive && <strong className="block mt-1">
          {hint ? <>{tryValue === 1 && board[0] === 0 ? t.coach.first : t.coach.follow} {board[0]} → {tryValue}</> : tryValue === 1 ? t.coach.cheer : fill(t.activity.guidedDone, { answer: tryValue })}
        </strong>}
      </Bubble>
      {example && (
        <Abacus className={interactive ? "[&>svg]:!max-h-[40vh]" : ""} board={board} readOnly={!hint} onChange={setBoard} glow={example.glow} hint={hint} showValues />
      )}
      {activity.fingers && <Fingers />}
      {hint
        ? <Button variant="quiet" onClick={() => setBoard(fromNumber(example!.value, example!.rods))}>{t.common.restart}</Button>
        : <ContinueButton onClick={() => onDone(0)} />}
    </div>
  );
};

export default Say;
