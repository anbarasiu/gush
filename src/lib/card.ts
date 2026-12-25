import mountains from '../assets/cards/mountains.jpg';
import dandelion from '../assets/cards/dandelion.jpg';
import bridge from '../assets/cards/bridge.jpg';
import pencils from '../assets/cards/pencils.jpg';
import leaf from '../assets/cards/leaf.jpg';
import summit from '../assets/cards/summit.jpg';
import { fitText } from './wrap';

export interface Background { name: string; ink: string; src?: string; color?: string }

const INK = '#15201f';
export const BACKGROUNDS: Background[] = [
  { name: 'Mountains', src: mountains.src, ink: INK },
  { name: 'Dandelion', src: dandelion.src, ink: INK },
  { name: 'Bridge', src: bridge.src, ink: INK },
  { name: 'Pencils', src: pencils.src, ink: INK },
  { name: 'Leaf', src: leaf.src, ink: INK },
  { name: 'Summit', src: summit.src, ink: INK },
  { name: 'White', color: '#ffffff', ink: '#1b1f22' },
  { name: 'Typewriter blue', color: '#1d4650', ink: '#ffffff' },
  { name: 'Leaf green', color: '#24452f', ink: '#ffffff' },
  { name: 'Charcoal', color: '#1b1f22', ink: '#ffffff' },
];
export const FONTS = [
  { name: 'Typewriter', css: '"Courier Prime", "Courier New", monospace' },
  { name: 'Sans', css: '"Source Sans Pro", sans-serif' },
  { name: 'Serif', css: 'Newsreader, Georgia, serif' },
];
export const SHAPES = [{ name: 'Square', height: 1080 }, { name: 'Story', height: 1920 }];

const WIDTH = 1080;
const MARGIN = 110;
const LEADING = 1.38;
const ADDRESS_FONT = '30px "Source Sans Pro", sans-serif';

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let image = images.get(src);
  if (!image) {
    image = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { images.delete(src); reject(new Error('image did not load')); };
      img.src = src;
    });
    images.set(src, image);
  }
  return image;
}

export interface CardOptions { text: string; background: Background; font: string; height: number }

/** Draws the card. Resolves to null if `isStale` says a newer choice has replaced this one. */
export async function drawCard(canvas: HTMLCanvasElement, o: CardOptions, isStale: () => boolean) {
  // Fonts arrive per alphabet, so the text itself decides which files are needed.
  const [img] = await Promise.all([
    o.background.src ? loadImage(o.background.src) : null,
    document.fonts.load(`40px ${o.font}`, o.text).catch(() => {}),
    document.fonts.load(ADDRESS_FONT).catch(() => {}),
  ]);
  if (isStale()) return null;

  canvas.width = WIDTH;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = o.background.color ?? '#ffffff';
  ctx.fillRect(0, 0, WIDTH, o.height);
  if (img) {
    const scale = Math.max(WIDTH / img.width, o.height / img.height);
    const w = img.width * scale, h = img.height * scale;
    ctx.drawImage(img, (WIDTH - w) / 2, (o.height - h) / 2, w, h);
    ctx.fillStyle = '#ffffff59';
    ctx.fillRect(0, 0, WIDTH, o.height);
  }

  const room = o.height - MARGIN * 2 - 70;
  const measureAt = (size: number) => {
    ctx.font = `${size}px ${o.font}`;
    return (s: string) => ctx.measureText(s).width;
  };
  const { lines, size, cut } = fitText(o.text, WIDTH - MARGIN * 2, room, LEADING, measureAt);

  ctx.font = `${size}px ${o.font}`;
  ctx.fillStyle = o.background.ink;
  ctx.textBaseline = 'middle';
  const top = MARGIN + (room - lines.length * size * LEADING) / 2;
  lines.forEach((line, i) => ctx.fillText(line, MARGIN, top + (i + 0.5) * size * LEADING));
  ctx.font = ADDRESS_FONT;
  ctx.fillText('gush.anbuu.in', MARGIN, o.height - MARGIN + 10);
  return { cut };
}
