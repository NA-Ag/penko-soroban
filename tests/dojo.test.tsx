import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { AppProvider } from '../AppContext';
import { ProgressProvider } from '../core/progress';
import { LESSONS } from '../core/lessons';
import Learn from '../views/Learn';
import Guided from '../views/activities/Guided';
import ProgressView from '../views/ProgressView';
import Say from '../views/activities/Say';
import { useSession } from '../components/Session';
import LessonPlayer from '../views/LessonPlayer';
import Practice from '../views/Practice';
import { Walkthrough } from '../components/Walkthrough';
import Exams from '../views/Exams';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function show(view: React.ReactNode, lessons: string[] = []) {
  localStorage.setItem('penko-soroban/progress', JSON.stringify({ version: 2, lessons, exams: [] }));
  await act(async () => {
    render(<AppProvider><ProgressProvider>{view}</ProgressProvider></AppProvider>);
  });
}

it('resumes the first missing lesson even when later lessons have stamps', async () => {
  await show(<Learn />, ['meet-beads', 'meet-read']);
  expect(screen.getByRole('link', { name: /Continue/ }).getAttribute('href')).toBe('#/lesson/meet-places');
  expect(screen.getByText('2 of 31 lessons done').closest('a')?.hash).toBe('#/progress');
});

it('offers practice when all lessons are stamped', async () => {
  await show(<Learn />, LESSONS.map(l => l.id));
  expect(screen.getByRole('link', { name: 'Practice' }).getAttribute('href')).toBe('#/practice');
});

it('lets learners revisit each lesson from the stamp card', async () => {
  await show(<ProgressView />, ['meet-beads']);
  expect(screen.getAllByRole('link').map(a => a.getAttribute('href'))).toEqual(LESSONS.map(l => '#/lesson/' + l.id));
});

const exercise = <Guided activity={{ type: 'guided', start: 1, rods: 2,
  terms: [{ op: '+', value: 3 }, { op: '+', value: 5 }] }} texts={{}} onDone={() => {}} />;

it('recovers the last correct partial move after errors on two rods', async () => {
  await show(exercise);
  const [tens, ones] = screen.getAllByRole('slider');
  fireEvent.keyDown(ones, { key: 'ArrowUp' });
  fireEvent.keyDown(tens, { key: 'h' });
  fireEvent.keyDown(ones, { key: 'h' });
  expect(screen.getByText('tens · 5 → 0')).toBeTruthy();
  fireEvent.keyDown(tens, { key: 'h' });
  expect(screen.getByText('ones · 7 → 2')).toBeTruthy();
  fireEvent.click(screen.getByText('Set it back to 2'));
  expect(screen.getByText('ones · 2 → 4')).toBeTruthy();
});

it('ignores rapid extra input during the pause between guided steps', async () => {
  vi.useFakeTimers();
  await show(exercise);
  const ones = screen.getAllByRole('slider')[1];
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowUp', 'h']) {
    fireEvent.keyDown(ones, { key });
  }
  act(() => vi.advanceTimersByTime(450));
  expect(screen.getByText('ones · 4 → 9')).toBeTruthy();
  fireEvent.keyDown(ones, { key: 'h' });
  act(() => vi.advanceTimersByTime(450));
  expect(screen.getByText('That makes 9.')).toBeTruthy();
});

it('starts with one real bead and carries the learner from 1 to 3', async () => {
  vi.stubGlobal('scrollTo', vi.fn());
  await show(<LessonPlayer id="meet-beads" />);
  expect(screen.queryByText('Continue')).toBeNull();
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
  fireEvent.click(screen.getByText('Continue'));
  expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('1');
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
  expect(screen.getByText('Continue')).toBeTruthy();
});

it('reviews only missed questions, even on a second pass', () => {
  const { result } = renderHook(() => useSession());
  for (const correct of [true, false, true, false]) act(() => result.current.answer(correct, 4));
  act(() => result.current.review!());
  expect(result.current.total(4)).toBe(2);
  expect(result.current.index).toBe(1);
  act(() => result.current.answer(true, 4));
  expect(result.current.index).toBe(3);
  act(() => result.current.answer(false, 4));
  act(() => result.current.review!());
  expect(result.current.index).toBe(3);
  expect(result.current.round).toBe(0);
  act(() => result.current.answer(true, 4));
  expect(result.current.review).toBeUndefined();
  act(() => result.current.restart());
  expect(result.current.total(4)).toBe(4);
  expect(result.current.round).toBe(1);
});

it('shortens an impossible list when switching to direct addition', async () => {
  await show(<Practice sub="drill" />);
  const choices = screen.getByRole('radiogroup', { name: 'Numbers per problem' });
  fireEvent.click(choices.querySelectorAll('button')[4]);
  fireEvent.click(screen.getByText('Direct only'));
  fireEvent.click(screen.getByText('Add'));
  expect(choices.querySelector('[aria-checked=true]')?.textContent).toBe('3');
  expect(choices.querySelectorAll('button')).toHaveLength(2);
  fireEvent.click(screen.getByText('Start'));
  expect(screen.getByText('Show me why')).toBeTruthy();
});

it('steps through a carry and can rewind the explanation', async () => {
  await show(<Walkthrough start={9} terms={[{ op: '+', value: 1 }]} rods={2} />);
  // jsdom has no native top layer. Exercise the real controls in an open dialog.
  const dialog = document.querySelector('dialog')!;
  dialog.showModal = () => { dialog.open = true; };
  fireEvent.click(screen.getByText('Show me why'));
  expect(screen.getByText('ones · 9 → 4')).toBeTruthy();
  fireEvent.click(screen.getByText('Next'));
  fireEvent.click(screen.getByText('Next'));
  expect(screen.getByText('tens · 0 → 1')).toBeTruthy();
  fireEvent.click(screen.getByText('Next'));
  expect(screen.getByText('That makes 10.')).toBeTruthy();
  fireEvent.click(screen.getByText('Back'));
  expect(screen.getByText('tens · 0 → 1')).toBeTruthy();
});

it('includes timed-out questions in untimed exam review without granting a pass', async () => {
  vi.useFakeTimers();
  await show(<Exams id="kyu-10" />);
  const start = () => fireEvent.click(screen.getByText('Start'));
  start();
  start();
  act(() => vi.advanceTimersByTime(301000));
  start();
  act(() => vi.advanceTimersByTime(181000));
  start();
  for (let i = 0; i < 3; i++) {
    act(() => vi.advanceTimersByTime(6000));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '9999' } });
    fireEvent.click(screen.getByText('Check'));
  }
  fireEvent.click(screen.getByText('Practise these again (13)'));
  expect(screen.queryByRole('timer')).toBeNull();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '9999' } });
  fireEvent.click(screen.getByText('Check'));
  expect(screen.getByText('Show me why')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem('penko-soroban/progress')!).exams).toEqual([]);
});

it('demonstrates thumb and index finger moves at the learner’s pace', async () => {
  await show(<Say activity={{ type: 'say', text: 'fingers', fingers: true }} texts={{ fingers: 'Tip' }} onDone={() => {}} />);
  for (const [i, label] of ['Thumb · 0 → 1', 'Index finger · 1 → 0', 'Index finger · 0 → 5', 'Index finger · 5 → 0'].entries()) {
    expect(screen.getByText(label)).toBeTruthy();
    fireEvent.click(screen.getByText('Show me'));
    expect(screen.getByLabelText('Rod 1: ' + [1, 0, 5, 0][i])).toBeTruthy();
    fireEvent.click(screen.getByText(i === 3 ? 'Try again' : 'Next'));
  }
  expect(screen.getByText('Thumb · 0 → 1')).toBeTruthy();
});
