import React, { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { fill } from '../i18n';
import { Button } from './ui';

// Explicit local voice only. Never fall back to the platform default, which
// could be remote. The manual sequence works without speech synthesis.
const ReadNumber = ({ value }: { value: number }) => {
  const { t, language } = useApp();
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const refresh = () => setVoice(synth.getVoices().find(v =>
      v.localService === true && v.lang.toLowerCase().split(/[-_]/)[0] === language));
    refresh();
    synth.addEventListener('voiceschanged', refresh);
    return () => synth.removeEventListener('voiceschanged', refresh);
  }, [language]);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (!reading || !voice) return;
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(String(value));
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = utterance.onerror = () => setReading(false);
    synth.speak(utterance);
    return () => {
      utterance.onend = utterance.onerror = null;
      if (synth.speaking || synth.pending) synth.cancel();
    };
  }, [voice, value, reading]);
  return voice ? <Button variant="quiet" disabled={reading} onClick={() => setReading(true)}>{t.access.listen}</Button> : null;
};

export const StepFlash = ({ numbers, onComplete }: { numbers: readonly number[]; onComplete: () => void }) => {
  const { t, settings } = useApp();
  const [index, setIndex] = useState(-1);
  const last = index === numbers.length - 1;
  return (
    <div className="text-center rounded-2xl border border-line bg-surface p-5 space-y-4">
      <p className="font-bold">{t.access.flash}</p>
      <div role="status" aria-atomic="true" className="min-h-32">
        {index < 0 ? t.common.ready : <>
          <p className="text-muted">{fill(t.common.of, { n: index + 1, total: numbers.length })}</p>
          <p className="tabular text-6xl font-extrabold my-3"><span className="sr-only">{t.abacus.value}: </span>{numbers[index]}</p>
        </>}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button autoFocus onClick={() => last ? onComplete() : setIndex(index + 1)}>
          {last ? t.common.answer : index < 0 ? t.common.start : t.common.next}
        </Button>
        {index >= 0 && settings.sound && <ReadNumber key={index} value={numbers[index]} />}
      </div>
    </div>
  );
};
