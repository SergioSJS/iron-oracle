import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { FaTimes } from 'react-icons/fa';
import { useI18n } from '../i18n/context';

/** `<dialog>` nativo: Esc, foco preso e devolvido ao fechar vêm de graça. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="dialog-body">
        <header className="dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" aria-label={t('close')} onClick={() => ref.current?.close()}>
            <FaTimes aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
