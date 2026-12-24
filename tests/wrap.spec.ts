import { expect, test } from '@playwright/test';
import { fitText, wrapText } from '../src/lib/wrap';

const measure = (s: string) => [...s].length; // one unit per character

test('keeps line breaks and blank lines', () => {
  expect(wrapText('one two three\n\nfour', 7, measure)).toEqual(['one two', 'three', '', 'four']);
});
test('splits a word wider than the line', () => {
  expect(wrapText('ab abcdefghij', 4, measure)).toEqual(['ab', 'abcd', 'efgh', 'ij']);
});
test('shrinks to fit, then cuts with an ellipsis', () => {
  const at = (size: number) => (s: string) => [...s].length * size;
  expect(fitText('hi', 1000, 1000, 1, at)).toMatchObject({ size: 88, cut: false });
  const long = fitText('word '.repeat(500), 1000, 1000, 1, at);
  expect(long).toMatchObject({ size: 32, cut: true });
  expect(long.lines).toHaveLength(31);
  expect(long.lines.at(-1)).toMatch(/…$/);
});
