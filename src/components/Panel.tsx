import { useEffect, useRef, type ReactNode } from 'react';

interface Props { id: string; title: string; open: boolean; onClose: () => void; children: ReactNode }

/** A native modal dialog, so Escape, focus trapping and returning focus come from the browser. */
export default function Panel({ id, title, open, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current!.open) ref.current!.showModal();
    if (!open && ref.current!.open) ref.current!.close();
  }, [open]);
  return (
    <dialog id={id} ref={ref} aria-labelledby={`${id}-title`} onClose={onClose}>
      <h2 id={`${id}-title`}>{title}</h2>
      <button className="x" aria-label="Close" onClick={onClose}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 2l16 16M18 2L2 18" /></svg>
      </button>
      {children}
    </dialog>
  );
}
