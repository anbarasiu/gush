import { useEffect, useRef, useState } from 'react';
import { BACKGROUNDS, FONTS, SHAPES, drawCard } from '../lib/card';
import Panel from './Panel';

interface Props { open: boolean; text: string; fromSelection: boolean; onClose: () => void }

const FILE = 'gush-card.png';

function canShareImages() {
  try {
    return !!navigator.canShare?.({ files: [new File([''], FILE, { type: 'image/png' })] });
  } catch { return false; }
}

export default function CardMaker({ open, text, fromSelection, onClose }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef(0);
  const [background, setBackground] = useState(0);
  const [font, setFont] = useState(0);
  const [shape, setShape] = useState(0);
  const [ready, setReady] = useState(false);
  const [cut, setCut] = useState(false);
  const [problem, setProblem] = useState('');
  const [sharing, setSharing] = useState(false);

  useEffect(() => setSharing(canShareImages()), []);

  useEffect(() => {
    if (!open) return;
    const mine = ++turn.current;
    const isStale = () => mine !== turn.current;
    setReady(false);
    setProblem('');
    drawCard(canvas.current!, { text, background: BACKGROUNDS[background], font: FONTS[font].css, height: SHAPES[shape].height }, isStale)
      .then((result) => {
        if (!result) return;
        setCut(result.cut);
        setReady(true);
      })
      .catch(() => { if (!isStale()) setProblem('That background did not load. Choose another one.'); });
  }, [open, text, background, font, shape]);

  const toFile = () => new Promise<File>((resolve, reject) => {
    canvas.current!.toBlob((b) => (b ? resolve(new File([b], FILE, { type: 'image/png' })) : reject(new Error('no image'))), 'image/png');
  });

  const download = async () => {
    try {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(await toFile());
      link.download = FILE;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch { setProblem('The card was not downloaded. Try again.'); }
  };

  const share = async () => {
    try {
      await navigator.share({ files: [await toFile()] });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setProblem('Sharing did not work. Download the card instead.');
    }
  };

  const note = problem
    || (cut ? 'This is too long for one card, so it is cut short. Close this and select the lines you want first.'
      : fromSelection ? 'Showing the lines you selected.'
        : 'To use only some lines, select them before you make a card.');

  return (
    <Panel id="card" title="Make a card" open={open} onClose={onClose}>
      <div id="maker">
        <div className="view"><canvas ref={canvas} role="img" aria-label="Preview of your card" /></div>
        <div className="opts">
          <fieldset className="sw">
            <legend>Background</legend>
            <div className="row">
              {BACKGROUNDS.map((b, i) => (
                <label key={b.name} title={b.name} style={b.src ? { backgroundImage: `url(${b.src})` } : { backgroundColor: b.color }}>
                  <input type="radio" name="background" aria-label={b.name} checked={i === background} onChange={() => setBackground(i)} />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="seg">
            <legend>Lettering</legend>
            <div className="row">
              {FONTS.map((f, i) => (
                <label key={f.name} style={{ fontFamily: f.css }}>
                  <input type="radio" name="font" checked={i === font} onChange={() => setFont(i)} />{f.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="seg">
            <legend>Shape</legend>
            <div className="row">
              {SHAPES.map((s, i) => (
                <label key={s.name}>
                  <input type="radio" name="shape" checked={i === shape} onChange={() => setShape(i)} />{s.name}
                </label>
              ))}
            </div>
          </fieldset>
          <p id="note" role="status">{note}</p>
          <div className="act">
            <button className="main" disabled={!ready} onClick={download}>Download</button>
            {sharing && <button disabled={!ready} onClick={share}>Share</button>}
          </div>
        </div>
      </div>
    </Panel>
  );
}
