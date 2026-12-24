import story from '../prompts/story.txt?raw';
import poem from '../prompts/poem.txt?raw';
import word from '../prompts/word.txt?raw';

export const KINDS = ['story', 'poem', 'word'] as const;
export type Kind = (typeof KINDS)[number];
export interface Prompt { line: string; gloss: string }

const lines = (raw: string) => raw.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

export const PROMPTS: Record<Kind, Prompt[]> = {
  story: lines(story).map((line) => ({ line, gloss: '' })),
  poem: lines(poem).map((line) => ({ line, gloss: '' })),
  // "Word: its meaning"
  word: lines(word).map((l) => {
    const [line, ...rest] = l.split(':');
    return { line: line.trim(), gloss: rest.join(':').trim() };
  }),
};

const decks: Partial<Record<Kind, Prompt[]>> = {};

/** Deals from a shuffled deck, so no prompt repeats until every one has been seen. */
export function nextPrompt(kind: Kind, showing?: string): Prompt {
  let deck = decks[kind];
  if (!deck?.length) {
    deck = decks[kind] = [...PROMPTS[kind]];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck.at(-1)!.line === showing) deck.unshift(deck.pop()!);
  }
  return deck.pop()!;
}
