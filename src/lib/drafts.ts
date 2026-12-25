import { nextPrompt, type Kind, type Prompt } from './prompts';

export interface Piece {
  id: string;
  kind: Kind;
  /** The prompt's own words are kept, so editing the prompt files never changes an old piece. */
  prompt: Prompt;
  text: string;
  updated: number;
}
interface Drafts { pieces: Piece[]; current: string | null }

const KEY = 'gush';
// Used on its own when the browser refuses storage, so writing still works until the tab closes.
let memory: Drafts = { pieces: [], current: null };
let working = true;

export function load(): Drafts {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved?.pieces)) memory = saved;
  } catch { /* unreadable or blocked: keep what is in memory */ }
  return memory;
}

function store(data: Drafts) {
  memory = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    working = true;
  } catch { working = false; }
}

export const isSaving = () => working;

export const blank = (kind: Kind = 'story', showing?: string): Piece => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  kind,
  prompt: nextPrompt(kind, showing),
  text: '',
  updated: 0,
});

/** Reads first, so pieces written in another tab are kept. An emptied piece leaves the list. */
export function save(piece: Piece): Piece {
  const next = { ...piece, updated: Date.now() };
  const others = load().pieces.filter((p) => p.id !== piece.id);
  store({ pieces: piece.text.trim() ? [next, ...others] : others, current: piece.id });
  return next;
}

export const setCurrent = (id: string) => store({ ...load(), current: id });

export const remove = (id: string) => {
  const data = load();
  store({ ...data, pieces: data.pieces.filter((p) => p.id !== id) });
};

export const restore = (piece: Piece) => {
  const data = load();
  const others = data.pieces.filter((p) => p.id !== piece.id);
  store({ ...data, pieces: [piece, ...others].sort((a, b) => b.updated - a.updated) });
};

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
