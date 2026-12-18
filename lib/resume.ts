import { CONFIG, asset } from './config';

/** Download the résumé as Dumidu-Resume.pdf, or open it in a tab if fetching fails. */
export async function downloadResume(): Promise<boolean> {
  const url = asset(CONFIG.resumeFile);
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('fetch');
    const b = await r.blob();
    const u = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = u; a.download = `${CONFIG.name}-Resume.pdf`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
    return true;
  } catch {
    window.open(url, '_blank', 'noopener');
    return false;
  }
}

export function openUrl(u: string) {
  if (!/^https:\/\//.test(u)) return;
  const a = document.createElement('a');
  a.href = u; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}
