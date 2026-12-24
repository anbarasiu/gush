type Measure = (text: string) => number;

/** Wraps to a width, keeps the writer's line breaks, and splits any word wider than a line. */
export function wrapText(text: string, width: number, measure: Measure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && measure(`${line} ${word}`) > width) {
        lines.push(line);
        line = '';
      }
      while (!line && measure(word) > width) {
        const chars = [...word];
        let n = chars.length;
        while (n > 1 && measure(chars.slice(0, n).join('')) > width) n--;
        if (n === chars.length) break;
        lines.push(chars.slice(0, n).join(''));
        word = chars.slice(n).join('');
      }
      line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return lines;
}

/** Finds the largest size that fits. Text too long even at the smallest size is cut with an ellipsis. */
export function fitText(text: string, width: number, height: number, leading: number, measureAt: (size: number) => Measure, max = 88, min = 32) {
  let size = max;
  let lines = wrapText(text, width, measureAt(size));
  while (lines.length * size * leading > height && size > min) {
    size -= 2;
    lines = wrapText(text, width, measureAt(size));
  }
  const most = Math.floor(height / (size * leading));
  const cut = lines.length > most;
  if (cut) {
    lines = lines.slice(0, most);
    const measure = measureAt(size);
    const last = [...lines[most - 1]];
    while (last.length && measure(`${last.join('').trimEnd()}…`) > width) last.pop();
    lines[most - 1] = `${last.join('').trimEnd()}…`;
  }
  return { lines, size, cut };
}
