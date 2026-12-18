import './ModalShell.scss';
import { ReactNode } from 'react';

export function ModalShell({
  children,
  ariaLabel,
}: {
  children: ReactNode;
  ariaLabel: string;
}) {
  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
    >
      <div className="modal card">{children}</div>
    </div>
  );
}
