import { useEffect, useState } from 'react';
import { FaCheck, FaCopy } from 'react-icons/fa';
import { useI18n } from '../i18n/context';

export function CopyButton({ text, label }: { text: () => string; label?: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(id);
  }, [state]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setState('copied');
    } catch {
      setState('failed');
    }
  };
  const message = state === 'copied' ? t('results.copied') : state === 'failed' ? t('results.copyFailed') : '';
  return (
    <button type="button" className={label ? 'text-button' : 'icon-button'} onClick={copy} aria-label={label ? undefined : t('results.copy')} title={label ? undefined : t('results.copy')}>
      {state === 'copied' ? <FaCheck aria-hidden /> : <FaCopy aria-hidden />}
      {label && <span>{message || label}</span>}
      <span className="sr-only" role="status">{message}</span>
    </button>
  );
}
