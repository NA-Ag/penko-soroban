import { useAdvance } from '../../components/useAdvance';
import React, { useMemo, useState } from 'react';
import type { Activity } from '../../core/lessons';
import { fromNumber } from '../../core/abacus';
import { randomWithDigits } from '../../core/problems';
import { fill } from '../../i18n';
import { useApp } from '../../AppContext';
import { Abacus } from '../../components/Abacus';
import { AnswerInput } from '../../components/AnswerInput';
import { Bubble } from '../../components/Bubble';
import { AFTER_CORRECT_MS, ContinueButton, Counter, type ActivityProps } from './shared';

type Read = Extract<Activity, { type: 'read' }>;

// The soroban shows a number: type what it says
const ReadNumber: React.FC<ActivityProps<Read>> = ({ activity, onDone }) => {
  const { t } = useApp();
  const values = useMemo(() => Array.from({ length: activity.count }, () => randomWithDigits(Math.random, activity.digits)), [activity]);
  const [index, setIndex] = useState(0);
  const [slips, setSlips] = useState(0);
  const [feedback, setFeedback] = useState<'good' | 'bad' | null>(null);

  const next = () => {
    setFeedback(null);
    if (index + 1 >= values.length) onDone(slips);
    else setIndex(i => i + 1);
  };

  const board = fromNumber(values[index], activity.rods);
  const [guess, setGuess] = useState(0);
  const manual = useAdvance(feedback === 'good', next, AFTER_CORRECT_MS);
  const submit = (answer: number) => {
    if (answer === values[index]) {
      setFeedback('good');
    } else {
      setGuess(answer);
      setFeedback('bad');
      setSlips(s => s + 1);
    }
  };

  return (
    <div className="space-y-5">
      <Counter n={index + 1} total={values.length} />
      <Bubble tone={feedback ?? 'plain'} pose={feedback === 'good' ? 'jump' : 'talk'}>
        {feedback === 'good' ? t.common.correct : feedback === 'bad' ? fill(t.common.wrong, { answer: values[index] }) : t.activity.read}
      </Bubble>
      {feedback === 'bad' && (
        <div className="flex justify-center flex-wrap gap-2">
          {board.map((digit, rod) => {
            const power = board.length - rod - 1;
            const different = Math.floor(guess / 10 ** power) % 10 !== digit;
            return (
              <div key={rod} className={`rounded-xl p-3 text-center bg-surface border ${different ? 'border-shu' : 'border-line'}`}>
                <p className="text-muted text-sm">{t.places[power]}</p>
                <strong>{digit >= 5 ? 5 : 0} + {digit % 5} = {digit}</strong>
              </div>
            );
          })}
        </div>
      )}
      <Abacus board={board} readOnly showValues={feedback === 'bad'} />
      {manual || feedback === 'bad' ? <ContinueButton onClick={next} /> : <AnswerInput key={index} onSubmit={submit} disabled={feedback === 'good'} />}
    </div>
  );
};

export default ReadNumber;
