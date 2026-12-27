import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { Button } from './ui';

// Unicode decimal digits occur in ordered blocks of ten. Some mathematical
// styles are adjacent, so take the offset modulo ten.
export const normalizeDigits = (text: string) => Array.from(text.match(/\p{Nd}/gu) ?? []).slice(0, 12).map(char => {
  const code = char.codePointAt(0)!;
  let zero = code;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return (code - zero) % 10;
}).join('');

// A big number box with a Check button. Opens the number keyboard on phones.
export const AnswerInput: React.FC<{ onSubmit: (value: number) => void; disabled?: boolean; label?: string; autoFocus?: boolean }> = ({
  onSubmit, disabled = false, label, autoFocus = true,
}) => {
  const { t, settings } = useApp();
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (settings.focusAnswers && autoFocus && !disabled) input.current?.focus(); }, [autoFocus, disabled, settings.focusAnswers]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSubmit(Number(text));
    setText('');
  };

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        ref={input}
        value={text}
        onChange={e => setText(normalizeDigits(e.target.value))}
        inputMode="numeric"
        autoComplete="off"
        aria-label={label ?? t.common.answer}
        placeholder={t.common.answer}
        disabled={disabled}
        className="min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-4 py-3 text-2xl font-extrabold tabular focus:border-shu focus:outline-none disabled:opacity-50"
      />
      <Button type="submit" disabled={disabled || !text}>{t.common.check}</Button>
    </form>
  );
};
