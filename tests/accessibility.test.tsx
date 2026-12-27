import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AppProvider, type Settings } from '../AppContext';
import { Abacus } from '../components/Abacus';
import { AnswerInput, normalizeDigits } from '../components/AnswerInput';
import { FlashRunner } from '../components/FlashRunner';
import { ProblemList } from '../components/ProblemList';
import { SessionResult } from '../components/Session';
import { Shell } from '../components/Shell';
import FreeAbacus from '../views/FreeAbacus';
import SettingsView from '../views/SettingsView';
import SetNumber from '../views/activities/SetNumber';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.className = '';
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function show(view: React.ReactNode, preferences: Partial<Settings> = {}) {
  localStorage.setItem('penko-soroban/settings', JSON.stringify(preferences));
  await act(async () => { render(<AppProvider>{view}</AppProvider>); });
}

it('keeps one rod in the tab order after changing from thirteen to five', async () => {
  await show(<FreeAbacus />);
  fireEvent.click(screen.getByRole('radio', { name: '13' }));
  fireEvent.keyDown(screen.getAllByRole('slider')[0], { key: 'End' });
  expect(document.activeElement).toBe(screen.getAllByRole('slider')[12]);
  fireEvent.click(screen.getByRole('radio', { name: '5' }));
  const rods = screen.getAllByRole('slider');
  expect(rods.filter(r => r.tabIndex === 0)).toEqual([rods[4]]);
});

it('describes the upper bead and active lower beads alongside a directed hint', async () => {
  await show(<Abacus board={[7]} onChange={() => {}} hint={{ rod: 0, bead: 'earth', delta: 2 }} />);
  expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('Heaven bead active. Earth beads: 2');
  expect(screen.getByRole('status').textContent).toContain('Earth beads · 2 · up');
});

it('offers native button controls on the selected rod', async () => {
  await show(<FreeAbacus />, { beadControls: true });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '0' } });
  fireEvent.click(screen.getByText('Heaven bead · down'));
  fireEvent.click(screen.getByText('Earth beads · up'));
  expect(screen.getAllByRole('slider')[0].getAttribute('aria-valuenow')).toBe('6');
});

it('uses arrow keys to change pace and preserves old settings', async () => {
  await show(<SettingsView />, { sound: false, theme: 'light' });
  fireEvent.keyDown(screen.getByText('Automatic'), { key: 'ArrowLeft' });
  expect(document.activeElement?.textContent).toBe('My pace');
  expect(screen.getByRole('switch', { name: /Flash Anzan/ }).hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByRole('switch', { name: 'High contrast' }));
  expect(document.documentElement.classList.contains('contrast')).toBe(true);
  expect(JSON.parse(localStorage.getItem('penko-soroban/settings')!)).toMatchObject({ sound: false, pace: 'manual', contrast: true });
});

it('moves focus to main without changing the app route', async () => {
  await show(<Shell section="learn"><h1>Learn</h1></Shell>);
  const current = window.location.hash;
  fireEvent.click(screen.getByText('Skip to main content'));
  expect(document.activeElement).toBe(screen.getByRole('main'));
  expect(window.location.hash).toBe(current);
});

it('accepts decimal digits across scripts and can leave focus on instructions', async () => {
  expect(normalizeDigits('१٢۳ ４৫๖𝟟۸')).toBe('12345678');
  const submit = vi.fn();
  await show(<AnswerInput onSubmit={submit} />, { focusAnswers: false });
  const field = screen.getByRole('textbox');
  expect(document.activeElement).not.toBe(field);
  fireEvent.change(field, { target: { value: '१२३' } });
  fireEvent.click(screen.getByText('Check'));
  expect(submit).toHaveBeenCalledWith(123);
});

it('can omit practice time while retaining the score', async () => {
  await show(<SessionResult correct={3} total={4} ms={4000} onAgain={vi.fn()} onBack={vi.fn()} />, { practiceTime: false });
  expect(screen.queryByText(/Time:/)).toBeNull();
  expect(screen.getByText('3 of 4 correct')).toBeTruthy();
});

it('localises spoken operators and identifies the current term', async () => {
  await show(<ProblemList current={1} terms={[{ op: '+', value: 8 }, { op: '-', value: 3 }]} />, { language: 'es' });
  const item = (await screen.findAllByRole('listitem'))[1];
  await screen.findByText('menos');
  expect(item.getAttribute('aria-current')).toBe('step');
});

it.each(['manual','slow'] as const)('honours %s pacing on a solved board', async pace => {
  vi.useFakeTimers();
  const done = vi.fn();
  await show(<SetNumber activity={{ type: 'set', rods: 1, values: [1] }} texts={{}} onDone={done} />, { pace });
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowUp' });
  act(() => vi.advanceTimersByTime(2000));
  expect(done).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(4000));
  if (pace === 'manual') {
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Continue'));
  }
  expect(done).toHaveBeenCalledTimes(1);
});

it('never speaks through a remote voice and waits for each number', async () => {
  vi.useFakeTimers();
  const synth = { getVoices: () => [{ lang: 'en-US', localService: false }], speak: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', class {});
  const done = vi.fn();
  await show(<FlashRunner numbers={[32, 45]} ms={300} onComplete={done} />, { stepFlash: true });
  fireEvent.click(screen.getByText('Start'));
  act(() => vi.advanceTimersByTime(9000));
  expect(screen.getByText('32')).toBeTruthy();
  expect(screen.queryByText('Read aloud')).toBeNull();
  fireEvent.click(screen.getByText('Next'));
  expect(screen.getByText('45')).toBeTruthy();
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Your answer'));
  expect(done).toHaveBeenCalledTimes(1);
  expect(synth.speak).not.toHaveBeenCalled();
});

it('reads a number only on request using a matching local voice', async () => {
  const voice = { lang: 'en-GB', localService: true };
  const speak = vi.fn();
  vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'de', localService: true }, voice], speak, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  await show(<FlashRunner numbers={[37]} ms={300} onComplete={vi.fn()} />, { pace: 'manual' });
  fireEvent.click(screen.getByText('Start'));
  expect(speak).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Read aloud'));
  expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: '37', voice }));
});
