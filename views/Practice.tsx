import { useAdvance } from '../components/useAdvance';
import { Walkthrough } from '../components/Walkthrough';
import React, { useMemo, useState } from 'react';
import { ArrowLeft, Brain, Calculator, Divide, Grid3x3, Hand, Sparkles, X as Times } from 'lucide-react';
import { routeHref, useApp } from '../AppContext';
import { drillProblem, lengths, specFor, type DrillSetup } from '../core/drills';
import { LESSONS } from '../core/lessons';
import { useProgress } from '../core/progress';
import { divProblem, mulProblem, randomInt, rodsFor, tableQuestion } from '../core/problems';
import { fill } from '../i18n';
import { AnswerInput } from '../components/AnswerInput';
import { Bubble } from '../components/Bubble';
import { DivOnAbacus } from '../components/DivOnAbacus';
import { ListOnAbacus } from '../components/ListOnAbacus';
import { MulOnAbacus } from '../components/MulOnAbacus';
import { ProblemList } from '../components/ProblemList';
import { SessionResult, useSession } from '../components/Session';
import { Button, buttonClass, Card, Choice, Page, PageTitle, Toggle } from '../components/ui';
import FreeAbacus from './FreeAbacus';

const BackLink: React.FC<{ to: string; label: string }> = ({ to, label }) => (
  <a href={routeHref(to)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink mb-4">
    <ArrowLeft size={16} aria-hidden="true" /> {label}
  </a>
);

// ── Setup choices ───────────────────────────────────────────────────────────

const DrillSetupForm: React.FC<{ value: DrillSetup; onChange: (v: DrillSetup) => void; onStart: () => void }> = ({ value, onChange, onStart }) => {
  const { t } = useApp();
  const row = (label: string, control: React.ReactNode) => (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {control}
    </div>
  );
  return (
    <Card className="p-5 space-y-5">
      <h2 className="font-display text-lg font-extrabold">{t.practice.setup}</h2>
      {row(t.practice.technique, <Choice label={t.practice.technique} value={value.technique} onChange={technique => onChange({ ...value, technique })}
        options={(['direct', 'five', 'ten', 'all'] as const).map(v => ({ value: v, label: t.practice.techniques[v] }))} />)}
      {row(t.practice.ops, <Choice label={t.practice.ops} value={value.ops} onChange={ops => onChange({ ...value, ops })}
        options={[{ value: '+', label: t.practice.opsAdd }, { value: '-', label: t.practice.opsSub }, { value: '+-', label: t.practice.opsBoth }]} />)}
      {row(t.practice.digits, <Choice label={t.practice.digits} value={value.digits} onChange={digits => onChange({ ...value, digits })}
        options={[1, 2, 3, 4].map(n => ({ value: n, label: String(n) }))} />)}
      {row(t.practice.numbers, <Choice label={t.practice.numbers} value={value.terms} onChange={terms => onChange({ ...value, terms })}
        options={lengths(value).map(n => ({ value: n, label: String(n) }))} />)}
      {row(t.practice.problems, <Choice label={t.practice.problems} value={value.count} onChange={count => onChange({ ...value, count })}
        options={[5, 10, 20].map(n => ({ value: n, label: String(n) }))} />)}
      <Button onClick={onStart} className="w-full sm:w-auto">{t.common.start}</Button>
    </Card>
  );
};

// ── Abacus and mental drills ────────────────────────────────────────────────

// Preserve instant feedback for timed quick-fire drills at the default pace.
function usePracticeFeedback(session: ReturnType<typeof useSession>, count: number, delay: number) {
  const { settings, t } = useApp();
  const [result, setResult] = useState<boolean | null>(null);
  const next = () => {
    if (result === null) return;
    session.answer(result, count);
    setResult(null);
  };
  const manual = useAdvance(result !== null, next, delay);
  const finish = (slips: number) => {
    if (!delay && settings.pace === 'auto') session.answer(slips === 0, count);
    else setResult(slips === 0);
  };
  const feedback = result !== null && (
    <div className="mt-3 space-y-2">
      {!delay && <Bubble tone="good" pose="jump">{t.common.correct}</Bubble>}
      {manual && <Button autoFocus onClick={next}>{t.common.next}</Button>}
    </div>
  );
  return { finish, feedback, pending: result !== null };
}

const Drill: React.FC<{ mental: boolean; challenge?: boolean }> = ({ mental, challenge = false }) => {
  const { t, navigate } = useApp();
  const [setup, setSetup] = useState<DrillSetup>({ technique: 'all', ops: '+-', digits: 1, terms: 3, count: 10 });
  const [running, setRunning] = useState(challenge);
  const session = useSession();
  const paced = usePracticeFeedback(session, setup.count, mental ? 0 : 500);
  const spec = specFor(setup);
  const rods = Math.max(3, rodsFor(spec));
  const problems = useMemo(() => running ? Array.from({ length: setup.count }, () => drillProblem(setup)) : [],
    [running, session.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [feedback, setFeedback] = useState<{ answer: number } | null>(null);
  const title = mental ? t.practice.mentalTitle : t.practice.drillTitle;
  if (!running) {
    return (
      <Page className="max-w-2xl">
        <BackLink to="practice" label={t.practice.title} />
        <PageTitle>{title}</PageTitle>
        <DrillSetupForm value={setup} onChange={next => {
          const sizes = lengths(next);
          setSetup({ ...next, terms: Math.min(next.terms, sizes[sizes.length - 1]) });
        }} onStart={() => { setRunning(true); session.restart(); }} />
      </Page>
    );
  }

  const problem = problems[session.index];
  return (
    <Page className="max-w-3xl">
      <BackLink to="practice" label={t.practice.title} />
      <PageTitle kicker={fill(t.activity.problem, { n: Math.min(session.position + 1, setup.count), total: session.total(setup.count) })}>{title}</PageTitle>
      {session.done ? (
        <SessionResult beads={!mental} correct={session.correct} total={session.total(setup.count)} ms={session.ms} onReview={session.review} 
          onAgain={() => session.restart()} onBack={() => setRunning(false)} />
      ) : mental ? (
        <div className="space-y-5">
          {feedback && <Bubble tone="bad">{fill(t.common.wrong, { answer: feedback.answer })}</Bubble>}
          <div className="flex justify-center"><ProblemList terms={problem.terms} /></div>
          {feedback && <Walkthrough terms={problem.terms} rods={rods} />}
          {feedback
            ? <Button onClick={() => { setFeedback(null); session.answer(false, setup.count); }} autoFocus>{t.common.next}</Button>
            : <AnswerInput disabled={paced.pending} key={`${session.round}-${session.index}`} onSubmit={n => {
              if (n === problem.answer) paced.finish(0); else setFeedback({ answer: problem.answer });
            }} />}
        </div>
      ) : (
        <ListOnAbacus key={`${session.round}-${session.index}`} problem={problem} rods={rods}
          onFinish={paced.finish} />
      )}
      {paced.feedback}
      {!session.done && <Button variant="quiet" className="mt-6" onClick={() => navigate('practice')}>{t.common.close}</Button>}
    </Page>
  );
};

// ── Multiplication and division ─────────────────────────────────────────────

// Sizes, labelled with an example problem of that size
const MUL_SIZES = [[2, 1, '47 × 6'], [3, 1, '315 × 8'], [2, 2, '47 × 26'], [3, 2, '315 × 26']] as const;
const DIV_SIZES = [[2, 1, '84 ÷ 4'], [3, 1, '936 ÷ 6'], [2, 2, '312 ÷ 24']] as const;

const MulDivPractice: React.FC<{ kind: 'mul' | 'div' }> = ({ kind }) => {
  const { t } = useApp();
  const sizes = kind === 'mul' ? MUL_SIZES : DIV_SIZES;
  const [size, setSize] = useState(0);
  const [remainder, setRemainder] = useState(false);
  const [running, setRunning] = useState(false);
  const session = useSession();
  const count = 5;
  const paced = usePracticeFeedback(session, count, kind === 'mul' ? 900 : 1200);
  const problems = useMemo(() => !running ? [] : Array.from({ length: count }, () => {
    const [x, y] = sizes[size];
    if (kind === 'mul') { const p = mulProblem(x, y); return [p.a, p.b] as const; }
    const p = divProblem(x, y, remainder);
    return [p.dividend, p.divisor] as const;
  }), [running, session.round]); // eslint-disable-line react-hooks/exhaustive-deps
  const title = kind === 'mul' ? t.practice.mulTitle : t.practice.divTitle;

  if (!running) {
    return (
      <Page className="max-w-2xl">
        <BackLink to="practice" label={t.practice.title} />
        <PageTitle>{title}</PageTitle>
        <Card className="p-5 space-y-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-muted">{t.practice.factors}</span>
            <Choice label={t.practice.factors} value={size} onChange={setSize} options={sizes.map(([, , example], i) => ({ value: i, label: example }))} />
          </div>
          {kind === 'div' && <Toggle label={t.practice.remainders} checked={remainder} onChange={setRemainder} />}
          <Button onClick={() => { setRunning(true); session.restart(); }}>{t.common.start}</Button>
        </Card>
      </Page>
    );
  }

  const [x, y] = problems[session.index] ?? [0, 0];
  return (
    <Page className="max-w-3xl">
      <BackLink to="practice" label={t.practice.title} />
      <PageTitle kicker={fill(t.activity.problem, { n: Math.min(session.position + 1, count), total: session.total(count) })}>{title}</PageTitle>
      {session.done ? (
        <SessionResult beads correct={session.correct} total={session.total(count)} ms={session.ms} onReview={session.review}
          onAgain={() => session.restart()} onBack={() => setRunning(false)} />
      ) : kind === 'mul' ? (
        <MulOnAbacus key={`${session.round}-${session.index}`} a={x} b={y} guided={false}
          onFinish={paced.finish} />
      ) : (
        <DivOnAbacus key={`${session.round}-${session.index}`} dividend={x} divisor={y} guided={false}
          onFinish={paced.finish} />
      )}
      {paced.feedback}
    </Page>
  );
};

// ── Quick-fire quizzes: times tables and friends ────────────────────────────

const QuickFire: React.FC<{ kind: 'tables' | 'friends' }> = ({ kind }) => {
  const { t } = useApp();
  const session = useSession();
  const count = 20;
  const paced = usePracticeFeedback(session, count, 0);
  const questions = useMemo(() => Array.from({ length: count }, () => {
    if (kind === 'tables') { const q = tableQuestion(); return { text: `${q.a} × ${q.b}`, prompt: fill(t.activity.quizTable, q), answer: q.answer }; }
    const total = Math.random() < 0.5 ? 5 : 10;
    const n = randomInt(Math.random, 1, total - 1);
    return { text: `${n} + ? = ${total}`, prompt: fill(total === 5 ? t.activity.quizFive : t.activity.quizTen, { n }), answer: total - n };
  }), [kind, session.round, t]);
  const [wrong, setWrong] = useState<number | null>(null);
  const title = kind === 'tables' ? t.practice.tablesTitle : t.practice.friendsTitle;
  const q = questions[session.index];

  return (
    <Page className="max-w-xl">
      <BackLink to="practice" label={t.practice.title} />
      <PageTitle kicker={!session.done && fill(t.activity.problem, { n: session.position + 1, total: session.total(count) })}>{title}</PageTitle>
      {session.done ? (
        <SessionResult correct={session.correct} total={session.total(count)} ms={session.ms} onReview={session.review} onAgain={session.restart} onBack={() => { window.location.hash = routeHref('practice'); }} />
      ) : (
        <div className="space-y-5">
          <p className="text-center font-extrabold text-6xl tabular py-6" aria-hidden="true">{q.text}</p>
          <p className="sr-only">{q.prompt}</p>
          {wrong !== null && <Bubble tone="bad">{fill(t.common.wrong, { answer: q.answer })}</Bubble>}
          {wrong !== null
            ? <Button onClick={() => { setWrong(null); session.answer(false, count); }} autoFocus>{t.common.next}</Button>
            : <AnswerInput disabled={paced.pending} key={`${session.round}-${session.index}`} onSubmit={n => {
              if (n === q.answer) paced.finish(0); else setWrong(n);
            }} />}
        </div>
      )}
      {paced.feedback}
    </Page>
  );
};

// ── The Practice tab ────────────────────────────────────────────────────────

const PracticeHome: React.FC = () => {
  const { t } = useApp();
  const { progress } = useProgress();
  const latest = [...progress.lessons].reverse().map(id => LESSONS.find(l => l.id === id)).find(Boolean);
  const lesson = latest ?? LESSONS[0];
  const items = [
    { to: 'drill', icon: Hand, title: t.practice.drillTitle, blurb: t.practice.drillBlurb },
    { to: 'mental', icon: Brain, title: t.practice.mentalTitle, blurb: t.practice.mentalBlurb },
    { to: 'mul', icon: Times, title: t.practice.mulTitle, blurb: t.practice.mulBlurb },
    { to: 'div', icon: Divide, title: t.practice.divTitle, blurb: t.practice.divBlurb },
    { to: 'tables', icon: Grid3x3, title: t.practice.tablesTitle, blurb: t.practice.tablesBlurb },
    { to: 'friends', icon: Sparkles, title: t.practice.friendsTitle, blurb: t.practice.friendsBlurb },
    { to: 'free', icon: Calculator, title: t.practice.freeTitle, blurb: t.practice.freeBlurb },
  ];
  return (
    <Page>
      <PageTitle>{t.practice.title}</PageTitle>
      <p className="text-muted mb-6 max-w-2xl">{t.practice.intro}</p>
      <div className="mb-6">
        <Bubble>
          <strong>{t.coach.invite}</strong>
          {latest && <p className="text-sm text-muted mt-2">{t.coach.revisit}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <a className={buttonClass()} href={routeHref('lesson', lesson.id)}>
              {latest ? t.lessons[lesson.id as keyof typeof t.lessons].title : t.home.start}
            </a>
            <a className={buttonClass('quiet')} href={routeHref('practice', 'challenge')}>{t.coach.challenge}</a>
          </div>
        </Bubble>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map(({ to, icon: Icon, title, blurb }) => (
          <a key={to} href={routeHref('practice', to)} className="flex items-start gap-4 p-4 rounded-2xl border border-line bg-surface shadow-card hover:border-shu/50 transition-colors">
            <span className="w-11 h-11 shrink-0 rounded-xl bg-shu/10 text-shu flex items-center justify-center"><Icon size={22} aria-hidden="true" /></span>
            <span>
              <span className="block font-display font-extrabold text-lg">{title}</span>
              <span className="block text-sm text-muted">{blurb}</span>
            </span>
          </a>
        ))}
      </div>
    </Page>
  );
};

const Practice: React.FC<{ sub?: string }> = ({ sub }) => {
  switch (sub) {
    case 'challenge': return <Drill mental={false} challenge />;
    case 'drill': return <Drill mental={false} />;
    case 'mental': return <Drill mental />;
    case 'mul': return <MulDivPractice kind="mul" />;
    case 'div': return <MulDivPractice kind="div" />;
    case 'tables': return <QuickFire kind="tables" />;
    case 'friends': return <QuickFire kind="friends" />;
    case 'free': return <FreeAbacus />;
    default: return <PracticeHome />;
  }
};

export default Practice;
