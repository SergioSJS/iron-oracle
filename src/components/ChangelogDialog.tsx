import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';
import { Dialog } from './Dialog';
import { Markdown } from './RichText';

export function ChangelogDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${import.meta.env.BASE_URL}CHANGELOG.md`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((s) => setText(s.replace(/^# .*\n/, '')))
      .catch(() => !ctrl.signal.aborted && setFailed(true));
    return () => ctrl.abort();
  }, []);
  return (
    <Dialog title={t('settings.changelog')} onClose={onClose}>
      <div className="prose">{failed ? <p role="alert">{t('changelog.error')}</p> : text === null ? <p>{t('loading')}</p> : <Markdown text={text} />}</div>
    </Dialog>
  );
}
