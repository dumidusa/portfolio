'use client';
import { useState } from 'react';
import { downloadResume } from '@/lib/resume';

/** résumé button state: one download at a time, short note if it opened in a tab instead */
export function useResume() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const download = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await downloadResume();
    setBusy(false);
    setNote(ok ? '' : 'Opened the PDF in a new tab.');
  };
  return { busy, note, download };
}
