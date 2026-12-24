{
const $ = (id) => document.getElementById(id);
const KEY = 'gush-prototype';

/* Storage: every piece lives in this browser. */
let canStore = true;
let memory = { pieces: [], current: null };
const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.pieces)) memory = saved;
  } catch { canStore = false; }
  return memory;
};
const store = (data) => {
  memory = data;
  try { localStorage.setItem(KEY, JSON.stringify(data)); canStore = true; } catch { canStore = false; }
};

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const blank = (kind = 'story') => ({ id: newId(), kind, prompt: next(kind), text: '' });

/* Prompts: go through a shuffled deck so none repeats until all are seen. */
const decks = {};
function next(kind) {
  if (!decks[kind]?.length) {
    const deck = PROMPTS[kind].map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (piece && deck.at(-1) === piece.prompt && piece.kind === kind) deck.unshift(deck.pop());
    decks[kind] = deck;
  }
  return decks[kind].pop();
}

let piece = null;

function showPrompt() {
  const [line, gloss = ''] = PROMPTS[piece.kind][piece.prompt] || PROMPTS[piece.kind][0];
  $('prompt').textContent = line;
  $('gloss').textContent = gloss;
  $('k-' + piece.kind).checked = true;
}
function showStatus() {
  const n = piece.text.trim() ? piece.text.trim().split(/\s+/).length : 0;
  const words = n + (n === 1 ? ' word' : ' words');
  $('status').textContent = !n ? 'Saves as you write' : canStore ? 'Saved on this device · ' + words : 'Not saved: browser storage is off · ' + words;
  $('make').disabled = !n;
}
function save() {
  const data = load();
  const others = data.pieces.filter((p) => p.id !== piece.id);
  piece.updated = Date.now();
  // Clearing the text removes the piece from the list, never while it still has words.
  store({ pieces: piece.text.trim() ? [{ ...piece }, ...others] : others, current: piece.id });
  showStatus();
}
function open(p) {
  piece = { ...p };
  $('text').value = piece.text;
  showPrompt();
  showStatus();
}
const focusText = () => $('text').focus({ preventScroll: true });

$('text').addEventListener('input', (e) => { piece.text = e.target.value; save(); });
// Changing the prompt or its kind only ever changes the prompt.
const changePrompt = (kind) => {
  piece.prompt = next(kind);
  piece.kind = kind;
  showPrompt();
  if (piece.text.trim()) save();
};
$('another').addEventListener('click', () => changePrompt(piece.kind));
document.querySelectorAll('[name=kind]').forEach((r) => r.addEventListener('change', () => changePrompt(r.value)));
$('new').addEventListener('click', () => {
  open(blank(piece.kind));
  store({ ...load(), current: piece.id });
  focusText();
});

/* Your pieces */
let removed = null;
function drawList() {
  const { pieces } = load();
  $('list').replaceChildren(...pieces.map((p) => {
    const li = document.createElement('li');
    const go = document.createElement('button');
    const line = document.createElement('span');
    const when = document.createElement('small');
    const del = document.createElement('button');
    go.className = 'open';
    line.textContent = p.text.trim().split('\n')[0];
    when.textContent = new Date(p.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    go.append(line, when);
    go.addEventListener('click', () => {
      open(p);
      store({ ...load(), current: p.id });
      $('pieces').close();
      focusText();
    });
    del.textContent = 'Delete';
    del.setAttribute('aria-label', 'Delete ' + line.textContent);
    del.addEventListener('click', () => {
      const data = load();
      removed = { piece: p, wasOpen: p.id === piece.id };
      store({ ...data, pieces: data.pieces.filter((x) => x.id !== p.id) });
      if (removed.wasOpen) open(blank(p.kind));
      drawList();
      $('undo').focus();
    });
    li.append(go, del);
    return li;
  }));
  $('undo').hidden = !removed;
  $('gone').textContent = removed ? 'Piece deleted' : pieces.length ? '' : 'Nothing here yet. Your first piece appears once you start writing.';
}
$('undo').addEventListener('click', () => {
  const data = load();
  store({ ...data, pieces: [removed.piece, ...data.pieces].sort((a, b) => b.updated - a.updated) });
  if (removed.wasOpen && !piece.text.trim()) open(removed.piece);
  removed = null;
  drawList();
});
$('showPieces').addEventListener('click', () => { removed = null; drawList(); $('pieces').showModal(); });

/* Cards */
const BACKS = [
  ...PHOTOS.map((p) => ({ ...p, ink: '#15201f' })),
  { name: 'White', color: '#ffffff', ink: '#1b1f22' },
  { name: 'Typewriter blue', color: '#1d4650', ink: '#ffffff' },
  { name: 'Leaf green', color: '#24452f', ink: '#ffffff' },
  { name: 'Charcoal', color: '#1b1f22', ink: '#ffffff' },
];
const FONTS = [
  { name: 'Typewriter', css: '"Courier Prime", "Courier New", monospace' },
  { name: 'Sans', css: '"Source Sans Pro", sans-serif' },
  { name: 'Serif', css: 'Newsreader, Georgia, serif' },
];
const SHAPES = [{ name: 'Square', h: 1080 }, { name: 'Story', h: 1920 }];
const pick = { bgs: 0, fonts: 0, shapes: 0 };
let cardText = '';
let fromSelection = false;

function choices(id, items, swatch) {
  items.forEach((item, i) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: id, id: id + i, checked: i === pick[id] });
    input.addEventListener('change', () => { pick[id] = i; drawCard(); });
    label.append(input);
    if (swatch) {
      input.setAttribute('aria-label', item.name);
      label.title = item.name;
      if (item.src) label.style.backgroundImage = `url(${item.src})`;
      else label.style.backgroundColor = item.color;
    } else {
      label.append(item.name);
      if (item.css) label.style.fontFamily = item.css;
    }
    $(id).append(label);
  });
}
choices('bgs', BACKS, true);
choices('fonts', FONTS);
choices('shapes', SHAPES);

// Wraps to width, keeps the writer's line breaks, and splits words wider than a line.
function wrap(ctx, text, width) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      if (line && ctx.measureText(line + ' ' + word).width > width) { lines.push(line); line = ''; }
      while (!line && ctx.measureText(word).width > width) {
        const chars = [...word];
        let n = chars.length;
        while (n > 1 && ctx.measureText(chars.slice(0, n).join('')).width > width) n--;
        if (n === chars.length) break;
        lines.push(chars.slice(0, n).join(''));
        word = chars.slice(n).join('');
      }
      line = line ? line + ' ' + word : word;
    }
    lines.push(line);
  }
  return lines;
}

const images = {};
const image = (src) => (images[src] ||= new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = src;
}));

let turn = 0;
async function drawCard() {
  const mine = ++turn;
  const back = BACKS[pick.bgs];
  const font = FONTS[pick.fonts].css;
  const W = 1080, H = SHAPES[pick.shapes].h, M = 110, LEAD = 1.38;
  const [img] = await Promise.all([
    back.src ? image(back.src) : null,
    document.fonts.load(`40px ${font}`).catch(() => {}),
    document.fonts.load('30px "Source Sans Pro"').catch(() => {}),
  ]);
  if (mine !== turn) return; // a newer choice is already being drawn

  const c = $('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = back.color || '#fff';
  ctx.fillRect(0, 0, W, H);
  if (img) {
    const k = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    ctx.fillStyle = '#ffffff59';
    ctx.fillRect(0, 0, W, H);
  }

  const room = H - M * 2 - 70;
  let size = 88, lines;
  for (; ; size -= 2) {
    ctx.font = `${size}px ${font}`;
    lines = wrap(ctx, cardText, W - M * 2);
    if (lines.length * size * LEAD <= room || size <= 32) break;
  }
  const max = Math.floor(room / (size * LEAD));
  const cut = lines.length > max;
  if (cut) { lines = lines.slice(0, max); lines[max - 1] = lines[max - 1].replace(/\W*\s?\S*$/, '') + '…'; }

  ctx.fillStyle = back.ink;
  ctx.textBaseline = 'middle';
  const top = M + (room - lines.length * size * LEAD) / 2;
  lines.forEach((l, i) => ctx.fillText(l, M, top + (i + 0.5) * size * LEAD));
  ctx.font = '30px "Source Sans Pro", sans-serif';
  ctx.fillText('gush.anbuu.in', M, H - M + 10);

  $('note').textContent = cut
    ? 'This is too long for one card, so it is cut short. Close this and select the lines you want first.'
    : fromSelection ? 'Showing the lines you selected.' : 'To use only some lines, select them before you make a card.';
}

$('make').addEventListener('click', () => {
  const t = $('text');
  const chosen = t.value.slice(t.selectionStart, t.selectionEnd).trim();
  fromSelection = !!chosen;
  cardText = chosen || t.value.trim();
  $('card').showModal();
  drawCard();
});

/* Hosted previews need the viewer's permission to save; a normal site uses a link. */
const hosted = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
const blob = () => new Promise((ok, no) => $('canvas').toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/png'));
$('save').addEventListener('click', async () => {
  try {
    const data = await blob();
    if (hosted) {
      const downloads = await hosted;
      if (!downloads) { $('note').textContent = 'Downloading is not available in this preview.'; return; }
      await downloads.save({ filename: 'gush-card.png', data });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = 'gush-card.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch { $('note').textContent = 'The card was not downloaded.'; }
});
const probe = new File([''], 'card.png', { type: 'image/png' });
$('share').hidden = !!hosted || !navigator.canShare?.({ files: [probe] });
$('share').addEventListener('click', async () => {
  try {
    await navigator.share({ files: [new File([await blob()], 'gush-card.png', { type: 'image/png' })] });
  } catch (e) { if (e.name !== 'AbortError') $('note').textContent = 'Sharing did not work. Download the card instead.'; }
});

document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

/* Start on the piece that was open last, or a fresh prompt. */
const start = (kept) => {
  const data = load();
  open(kept?.piece || data.pieces.find((p) => p.id === data.current) || blank());
  focusText();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ piece }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
