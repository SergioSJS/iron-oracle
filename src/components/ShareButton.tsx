import { useEffect, useState } from 'react';
import { FaCheck, FaShareAlt } from 'react-icons/fa';
import { useI18n } from '../i18n/context';

/** Link da tela atual: no toque abre o compartilhar do aparelho; com mouse, copia. */
export function ShareButton({ title }: { title: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(id);
  }, [state]);
  const share = async () => {
    const url = window.location.href;
    if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      setState('failed');
    }
  };
  const message = state === 'copied' ? t('share.copied') : state === 'failed' ? t('results.copyFailed') : '';
  return (
    <span className="share">
      <button type="button" className="icon-button" onClick={share} aria-label={t('share.label', { name: title })} title={t('share.short')}>
        {state === 'copied' ? <FaCheck aria-hidden /> : <FaShareAlt aria-hidden />}
      </button>
      <span className="share-note" role="status">{message}</span>
    </span>
  );
}
