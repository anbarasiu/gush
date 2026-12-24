import { useEffect, useRef, useState, type ReactNode } from 'react';
import { blank, countWords, isSaving, load, save, setCurrent, type Piece } from '../lib/drafts';
import { KINDS, nextPrompt, type Kind } from '../lib/prompts';
import CardMaker from './CardMaker';
import Pieces from './Pieces';

/** `children` is the logo, rendered by Astro. */
export default function Writer({ children }: { children?: ReactNode }) {
  // Null until the browser takes over: the prompt is random and drafts live on the device.
  const [piece, setPiece] = useState<Piece | null>(null);
  const [panel, setPanel] = useState<'card' | 'pieces' | null>(null);
  const [card, setCard] = useState({ text: '', fromSelection: false });
  const editor = useRef<HTMLTextAreaElement>(null);
  const focusEditor = useRef(false);

  useEffect(() => {
    const { pieces, current } = load();
    const kept = pieces.find((p) => p.id === current);
    // Someone may start typing before the script has loaded. Keep those words, as a new piece.
    const early = editor.current!.value;
    if (early.trim()) setPiece(save({ ...blank(), text: early }));
    else setPiece(kept ?? blank());
    editor.current!.focus({ preventScroll: true });
  }, []);

  // Runs after a panel has closed, since closing moves focus back to the button that opened it.
  useEffect(() => {
    if (!focusEditor.current) return;
    focusEditor.current = false;
    editor.current!.focus({ preventScroll: true });
  });

  const open = (next: Piece) => {
    setCurrent(next.id);
    setPiece(next);
    setPanel(null);
    focusEditor.current = true;
  };
  // Changing the prompt or its kind never touches the writing.
  const changePrompt = (kind: Kind) => {
    const next = { ...piece!, kind, prompt: nextPrompt(kind, piece!.prompt.line) };
    setPiece(next.text.trim() ? save(next) : next);
  };
  const makeCard = () => {
    const { value, selectionStart, selectionEnd } = editor.current!;
    const chosen = value.slice(selectionStart, selectionEnd).trim();
    setCard({ text: chosen || value.trim(), fromSelection: !!chosen });
    setPanel('card');
  };

  const words = countWords(piece?.text ?? '');
  const count = `${words} ${words === 1 ? 'word' : 'words'}`;
  const status = !words ? 'Saves as you write'
    : isSaving() ? `Saved on this device · ${count}`
      : `Not saved: browser storage is off · ${count}`;

  return (
    <>
      <div id="app">
        <header>
          {children}
          <nav>
            <button disabled={!piece} onClick={() => open(blank(piece!.kind, piece!.prompt.line))}>New piece</button>
            <button disabled={!piece} onClick={() => setPanel('pieces')}>Your pieces</button>
          </nav>
        </header>
        <main className="panel">
          <h1 id="prompt" aria-live="polite">{piece?.prompt.line}</h1>
          <p id="gloss">{piece?.prompt.gloss}</p>
          <div className="pick">
            <fieldset aria-label="Kind of prompt">
              {KINDS.map((kind) => (
                <label key={kind}>
                  <input type="radio" name="kind" value={kind} disabled={!piece} checked={(piece?.kind ?? 'story') === kind} onChange={() => changePrompt(kind)} />
                  {kind[0].toUpperCase() + kind.slice(1)}
                </label>
              ))}
            </fieldset>
            <button id="another" disabled={!piece} onClick={() => changePrompt(piece!.kind)}>Another prompt</button>
          </div>
          <textarea
            id="text"
            ref={editor}
            aria-label="Your writing"
            placeholder="Start writing…"
            autoComplete="off"
            value={piece?.text ?? ''}
            onChange={(e) => { if (piece) setPiece(save({ ...piece, text: e.target.value })); }}
          />
          <footer>
            <span id="status" role="status">{status}</span>
            <button className="main" disabled={!words} onClick={makeCard}>Make a card</button>
          </footer>
        </main>
        <p className="credit">
          <a href="/contribute/">Make Gush better</a>
          <a href="https://www.twitter.com/anbarasiu">© @anbarasiu</a>
        </p>
      </div>
      <CardMaker open={panel === 'card'} {...card} onClose={() => setPanel(null)} />
      <Pieces
        open={panel === 'pieces'}
        onOpen={open}
        onRemoved={(p) => { if (p.id === piece?.id) setPiece(blank(p.kind, p.prompt.line)); }}
        onRestored={(p) => { if (!piece?.text.trim()) { setCurrent(p.id); setPiece(p); } }}
        onClose={() => setPanel(null)}
      />
    </>
  );
}
