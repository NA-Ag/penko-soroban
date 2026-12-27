import React from 'react';
import { ArrowRight } from 'lucide-react';
import { routeHref, useApp } from '../AppContext';
import { UNITS } from '../core/course';
import { LESSONS, lessonsIn } from '../core/lessons';
import { useProgress } from '../core/progress';
import { fill } from '../i18n';
import { DojoWindow } from '../components/DojoWindow';
import { Seal } from '../components/Seal';
import { Card, Page, buttonClass } from '../components/ui';

// The Learn tab: Penko's welcome (or "continue where you left off"), then the course path
const Learn: React.FC = () => {
  const { t } = useApp();
  const { progress } = useProgress();
  const count = LESSONS.filter(l => progress.lessons.includes(l.id)).length;
  const started = count > 0;
  const next = LESSONS.find(l => !progress.lessons.includes(l.id));
  const nextTitle = next && (t.lessons[next.id as keyof typeof t.lessons] as { title: string }).title;

  return (
    <Page>
      <Card className="mb-8 overflow-hidden">
        <section className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8 p-5 sm:p-8 text-center sm:text-left">
          <DojoWindow celebrating={!next} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">{started ? t.home.welcomeBack : t.home.greeting}</h1>
            <p className="text-muted leading-relaxed mb-4">
              {!next ? t.home.allDone : started ? t.units[next.unit].blurb : t.home.intro}
            </p>
            <a href={next ? routeHref('lesson', next.id) : routeHref('practice')} className={buttonClass()}>
              {next ? started ? fill(t.home.continue, { lesson: nextTitle ?? '' }) : t.home.start : t.nav.practice}
              <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
            </a>
          </div>
        </section>
        {started && (
          <a href={routeHref('progress')} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 sm:px-8 py-3 border-t border-line bg-paper/60 hover:bg-sunken focus-visible:-outline-offset-4">
            <span className="flex flex-wrap gap-0.5 sm:gap-1 text-shu" aria-hidden="true">
              {UNITS.map(unit => (
                <Seal key={unit.id} kanji={unit.kanji} size={24}
                  filled={lessonsIn(unit.id).every(l => progress.lessons.includes(l.id))} />
              ))}
            </span>
            <span className="flex items-center gap-2 text-sm font-bold">
              {fill(t.course.progress, { done: count, total: LESSONS.length })}
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </a>
        )}
      </Card>

      <h2 className="font-display text-xl font-extrabold mb-4">{t.course.title}</h2>
      <ol className="relative before:absolute before:left-[22px] before:top-6 before:bottom-6 before:border-l-2 before:border-dashed before:border-line">
        {UNITS.map((unit, i) => {
          const lessons = lessonsIn(unit.id);
          const done = lessons.filter(l => progress.lessons.includes(l.id)).length;
          const complete = done === lessons.length;
          const current = next?.unit === unit.id;
          return (
            <li key={unit.id} className="relative mb-3">
              <a href={routeHref('learn', unit.id)} className={`group flex items-start gap-4 p-3 -m-1 rounded-2xl hover:bg-surface transition-colors ${current ? 'bg-surface shadow-card ring-1 ring-line' : ''}`}>
                <span className="relative z-10 bg-paper rounded-lg text-shu">
                  <Seal kanji={unit.kanji} size={46} filled={complete} />
                </span>
                <span className="min-w-0 flex-1 pt-0.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-muted">{fill(t.course.unit, { n: i + 1 })}
                    {current && <span className="text-shu"> · {t.course.lessonNext}</span>}
                    {complete && <span className="text-ok"> · {t.course.lessonDone}</span>}
                  </span>
                  <span className="block font-display text-lg font-extrabold leading-snug group-hover:text-shu transition-colors">{t.units[unit.id].title}</span>
                  <span className="block text-sm text-muted">{t.units[unit.id].blurb}</span>
                  {done > 0 && (
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-1.5 w-24 rounded-full bg-sunken overflow-hidden">
                        <span className="block h-full bg-shu" style={{ width: `${(done / lessons.length) * 100}%` }} />
                      </span>
                      <span className="text-xs text-muted">{fill(t.course.progress, { done, total: lessons.length })}</span>
                    </span>
                  )}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </Page>
  );
};

export default Learn;
