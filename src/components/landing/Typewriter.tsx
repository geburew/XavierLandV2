'use client';

import { useEffect, useRef, useState } from 'react';

const PHRASES = [
  'Download, enhance, inspect & generate.',
  'Your focused web tools workspace.',
  'Built on 25 original scraper engines.',
];

export function Typewriter() {
  const [text, setText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      setText(PHRASES[0]!);
      return;
    }
    const phrase = PHRASES[phraseIndex % PHRASES.length]!;
    let i = 0;
    const step = () => {
      i += 1;
      setText(phrase.slice(0, i));
      if (i < phrase.length) {
        timer.current = setTimeout(step, 34);
      } else {
        timer.current = setTimeout(() => setPhraseIndex((p) => p + 1), 2600);
      }
    };
    timer.current = setTimeout(step, 120);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [phraseIndex, reduced]);

  return (
    <h1 className="typewriter">
      <span aria-hidden="true">{text}</span>
      <span aria-hidden="true" className="tw-caret" />
      <span className="sr-only">{PHRASES.join('. ')}.</span>
    </h1>
  );
}
