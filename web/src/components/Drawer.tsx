import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./Icons";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Native <dialog> styled as a right-hand sheet (desktop) or bottom sheet (phone). Focus trap and Esc come free. */
export function Drawer({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="flex h-full max-h-[88vh] flex-col md:max-h-none">
        <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3">
          <h2 className="h-section">{title}</h2>
          <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <CloseIcon width={18} height={18} />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
