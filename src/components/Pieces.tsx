import { useEffect, useRef, useState } from 'react';
import { load, remove, restore, type Piece } from '../lib/drafts';
import Panel from './Panel';

interface Props {
  open: boolean;
  onOpen: (piece: Piece) => void;
  onRemoved: (piece: Piece) => void;
  onRestored: (piece: Piece) => void;
  onClose: () => void;
}

export default function Pieces({ open, onOpen, onRemoved, onRestored, onClose }: Props) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [removed, setRemoved] = useState<Piece | null>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setPieces(load().pieces);
    setRemoved(null);
  }, [open]);
  useEffect(() => { if (removed) undoButton.current?.focus(); }, [removed]);

  const drop = (piece: Piece) => {
    remove(piece.id);
    onRemoved(piece);
    setPieces(load().pieces);
    setRemoved(piece);
  };
  const undo = () => {
    restore(removed!);
    onRestored(removed!);
    setPieces(load().pieces);
    setRemoved(null);
  };

  return (
    <Panel id="pieces" title="Your pieces" open={open} onClose={onClose}>
      <ul id="list">
        {pieces.map((p) => {
          const first = p.text.trim().split('\n')[0];
          return (
            <li key={p.id}>
              <button className="open" onClick={() => onOpen(p)}>
                <span>{first}</span>
                <small>{new Date(p.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</small>
              </button>
              <button aria-label={`Delete ${first}`} onClick={() => drop(p)}>Delete</button>
            </li>
          );
        })}
      </ul>
      <div className="foot">
        <span role="status">
          {removed ? 'Piece deleted' : pieces.length ? '' : 'Nothing here yet. Your first piece appears once you start writing.'}
        </span>
        {removed && <button ref={undoButton} onClick={undo}>Undo</button>}
      </div>
    </Panel>
  );
}
