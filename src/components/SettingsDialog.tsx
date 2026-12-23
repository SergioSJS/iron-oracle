import type { GameMode, Language } from '../engine/types';
import { useI18n } from '../i18n/context';
import { GAME_SWATCH, colorFor, hexToHue, hueToHex } from '../state/diceColor';
import type { DiceColor } from '../state/diceColor';
import { prefersStill } from '../state/useImpact';
import type { StringKey } from '../i18n/strings';
import { Dialog } from './Dialog';
import { Brand } from './MadeBy';

export type Appearance = 'dark' | 'light';

interface Props {
  appearance: Appearance;
  delve: boolean;
  dice: boolean;
  diceOnSets: boolean;
  diceColor: DiceColor;
  game: GameMode;
  effects: boolean;
  sound: boolean;
  onLanguage: (l: Language) => void;
  onAppearance: (a: Appearance) => void;
  onDice: (on: boolean) => void;
  onDiceOnSets: (on: boolean) => void;
  onDiceColor: (c: DiceColor) => void;
  onEffects: (on: boolean) => void;
  onSound: (on: boolean) => void;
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

/** Cores prontas, as mesmas do Pocket Moves. */
const DICE_PRESETS: Array<{ hex: DiceColor; name: StringKey }> = [
  { hex: '#2e8555', name: 'settings.diceColor.green' },
  { hex: '#ca181a', name: 'settings.diceColor.red' },
  { hex: '#805a90', name: 'settings.diceColor.purple' },
  { hex: '#427faa', name: 'settings.diceColor.blue' },
  { hex: '#883529', name: 'settings.diceColor.brown' },
  { hex: '#1d1d1b', name: 'settings.diceColor.black' },
];
const RAINBOW = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map(hueToHex).join(', ')})`;

function DiceColorPicker({ value, game, onChange }: { value: DiceColor; game: GameMode; onChange: (c: DiceColor) => void }) {
  const { t } = useI18n();
  const swatches = [{ hex: 'game' as DiceColor, name: 'settings.diceColor.game' as StringKey }, ...DICE_PRESETS];
  return (
    <fieldset className="dice-color">
      <legend>{t('settings.diceColor')}</legend>
      <div className="swatches">
        {swatches.map(({ hex, name }) => (
          <label key={hex} title={t(name)}>
            <input type="radio" name="dice-color" aria-label={t(name)} checked={value === hex} onChange={() => onChange(hex)} />
            <span style={{ background: hex === 'game' ? GAME_SWATCH : hex }} />
          </label>
        ))}
      </div>
      <label className="hue">
        <span>{t('settings.diceColor.hue')}</span>
        <input type="range" min={0} max={359} value={hexToHue(colorFor(value, game))} style={{ background: RAINBOW }} onChange={(e) => onChange(hueToHex(Number(e.target.value)))} />
      </label>
    </fieldset>
  );
}

export function SettingsDialog({ appearance, delve, dice, diceOnSets, diceColor, game, effects, sound, onDice, onDiceOnSets, onDiceColor, onEffects, onSound, onLanguage, onAppearance, onDelve, onChangelog, onClose }: Props) {
  const { lang, t } = useI18n();
  return (
    <Dialog title={t('settings.title')} onClose={onClose}>
      <Brand />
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
      {dice && (
        <div className="sub-options">
          <label className="check">
            <input type="checkbox" checked={diceOnSets} onChange={(e) => onDiceOnSets(e.target.checked)} /> <span>{t('settings.dice.sets')}</span>
          </label>
          <DiceColorPicker value={diceColor} game={game} onChange={onDiceColor} />
        </div>
      )}
      <label className="check">
        <input type="checkbox" checked={effects} onChange={(e) => onEffects(e.target.checked)} />
        <span>{t('settings.effects')}{prefersStill() && <small>{t('settings.effects.still')}</small>}</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={sound} onChange={(e) => onSound(e.target.checked)} /> <span>{t('settings.sound')}</span>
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
        <a className="link" href="https://github.com/sergiosjs/iron-oracle">GitHub</a>
        <a className="link" href="https://www.ironswornrpg.com/">ironswornrpg.com</a>
      </p>
    </Dialog>
  );
}
