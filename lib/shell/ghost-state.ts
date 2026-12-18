import { CONFIG } from '../config';
import { store } from '../format';

export const HOME = '/home/' + CONFIG.user;

export type GhostData = {
  banner: string;
  dossiers: GhostItem[]; ideas: GhostItem[]; research: GhostItem[]; graveyard: GhostItem[];
  manifesto: string;
};
export type GhostItem = { id: string; name: string; status: string; line: string; rows: [string, string][] };

/** state of the hidden layer: the locked ~/.ghost folder and the ssh session */
export const GHOST = {
  on: false,
  locked: true,
  perm: 'd---------',
  known: typeof window !== 'undefined' && store.get('known_hosts') === '1',
  data: null as GhostData | null,
};

export const ghostLocked = (p: string) => GHOST.locked && (p === HOME + '/.ghost' || String(p).startsWith(HOME + '/.ghost/'));
export const lsPerm = (path: string, n: { t: string }) => (path === HOME + '/.ghost' ? GHOST.perm : n.t === 'd' ? 'drwxr-xr-x' : '-rw-r--r--');
