import React from 'react';
import { routeHref, useApp } from '../AppContext';
import { type UNITS } from '../core/course';
import { lessonsIn } from '../core/lessons';
import { useProgress } from '../core/progress';
import { Seal } from './Seal';

export const UnitStamps = ({ unit, earned }: { unit: typeof UNITS[number]; earned?: string }) => {
  const { t } = useApp();
  const { lessonDone } = useProgress();
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {lessonsIn(unit.id).map(lesson => {
        const done = lessonDone(lesson.id);
        const title = t.lessons[lesson.id as keyof typeof t.lessons].title;
        const current = lesson.id === earned;
        return (
          <a key={lesson.id} href={current ? routeHref('progress') : routeHref('lesson', lesson.id)} title={current ? t.progress.stampCard : title}
            aria-label={current ? `${title} · ${t.progress.stampCard}` : done ? `${title} · ${t.course.lessonDone}` : title}
            className={`rounded-lg p-1.5 hover:bg-sunken ${done ? 'text-shu' : 'text-muted'}`}>
            <Seal kanji={done ? '済' : unit.kanji} filled={done} size={32}
              className={current ? 'earned-stamp' : ''} />
          </a>
        );
      })}
    </div>
  );
};
