import { readFileSync } from 'node:fs';

/** How many word prompts there are, read from the file so adding prompts does not break the tests. */
export const PROMPT_COUNT = readFileSync('src/prompts/word.txt', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).length;
