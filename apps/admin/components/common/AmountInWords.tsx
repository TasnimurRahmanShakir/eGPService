'use client';

import React from 'react';
import { numberToTakaWords } from '@/lib/amount-words';

interface AmountInWordsProps {
  value: unknown;
}

/**
 * Renders the entered Taka amount in words in a fixed-height slot
 * so the input field and surrounding layout never shift while typing.
 */
export function AmountInWords({ value }: AmountInWordsProps) {
  const words = numberToTakaWords(value);

  return (
    <div
      style={{
        minHeight: '2.25rem',
        lineHeight: '1.3',
        marginTop: '0.25rem',
        fontSize: '0.72rem',
        fontWeight: 600,
        color: words ? '#0F766E' : 'transparent',
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        userSelect: words ? 'text' : 'none',
      }}
      title={words || undefined}
      aria-live="polite"
    >
      {words || '\u00A0'}
    </div>
  );
}
