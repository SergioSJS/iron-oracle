import type { Language } from '../engine/types';
import { useI18n } from '../i18n/context';
import { Dialog } from './Dialog';

export type Appearance = 'dark' | 'light';

interface Props {
  appearance: Appearance;
  delve: boolean;
  dice: boolean;
  onLanguage: (l: Language) => void;
  onAppearance: (a: Appearance) => void;
  onDice: (on: boolean) => void;
  onDelve: (on: boolean) => void;
  onChangelog: () => void;
  onClose: () => void;
}

export function Choice<T extends string>({ legend, name, value, options, onChange }: { legend: string; name: string; value: T; options: Array<{ value: T; label: string; hint?: string }>; onChange: (v: T) => void }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="choice-options">
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.label}{o.hint && <small>{o.hint}</small>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsDialog({ appearance, delve, dice, onDice, onLanguage, onAppearance, onDelve, onChangelog, onClose }: Props) {
  const { lang, t } = useI18n();
  return (
    <Dialog title={t('settings.title')} onClose={onClose}>
      <Choice legend={t('settings.language')} name="language" value={lang} onChange={onLanguage} options={[{ value: 'pt', label: 'Português' }, { value: 'en', label: 'English' }]} />
      <Choice
        legend={t('settings.theme')}
        name="appearance"
        value={appearance}
        onChange={onAppearance}
        options={[{ value: 'dark', label: t('settings.theme.dark') }, { value: 'light', label: t('settings.theme.light') }]}
      />
      <label className="check">
        <input type="checkbox" checked={dice} onChange={(e) => onDice(e.target.checked)} /> <span>{t('settings.dice')}</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={delve} onChange={(e) => onDelve(e.target.checked)} /> <span>{t('settings.delve')}</span>
      </label>
      <h3>{t('settings.keys')}</h3>
      <dl className="keys">
        <div><dt><kbd>1</kbd> – <kbd>5</kbd></dt><dd>{t('settings.keys.ask')}</dd></div>
        <div><dt><kbd>/</kbd></dt><dd>{t('settings.keys.search')}</dd></div>
        <div><dt><kbd>R</kbd></dt><dd>{t('settings.keys.reroll')}</dd></div>
      </dl>
      <p className="credits">{t('settings.credits')}</p>
      <p className="credits-links">
        <button type="button" className="link" onClick={onChangelog}>{t('settings.changelog')}</button>
        <a className="link" href="https://meioorc.com" target="_blank" rel="noopener">Meio-Orc</a>
        <a className="link" href="https://github.com/sergiosjs/iron-oracle">GitHub</a>
        <a className="link" href="https://www.ironswornrpg.com/">ironswornrpg.com</a>
      </p>
    </Dialog>
  );
}
