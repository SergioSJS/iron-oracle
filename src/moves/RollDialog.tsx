import { useState } from 'react';
import { FaMinus, FaPlus } from 'react-icons/fa';
import { ALL_STATS, MOMENTUM, SCORE_MAX } from '../engine/action';
import type { ActionRequest, Stat } from '../engine/action';
import { D10Icon } from '../components/D10Icon';
import { Dialog } from '../components/Dialog';
import { Choice } from '../components/SettingsDialog';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import type { Character } from '../state/useCharacter';
import { moveOf } from './content';
import { setupOf } from './rolls';
import './moves.css';

export interface RollAsk {
  /** Sem movimento: rolagem livre, com todos os atributos. */
  id?: string;
  stat?: Stat;
}

function Stepper({ label, value, min, max, signed, onChange }: { label: string; value: number; min: number; max: number; signed?: boolean; onChange: (n: number) => void }) {
  const { t } = useI18n();
  const shown = value < 0 ? `−${-value}` : signed ? `+${value}` : value;
  return (
    <div className="roll-line" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="stepper">
        <button type="button" className="icon-button" aria-label={t('roll.less', { name: label })} disabled={value <= min} onClick={() => onChange(value - 1)}><FaMinus aria-hidden /></button>
        <output>{shown}</output>
        <button type="button" className="icon-button" aria-label={t('roll.more', { name: label })} disabled={value >= max} onClick={() => onChange(value + 1)}><FaPlus aria-hidden /></button>
      </div>
    </div>
  );
}

/** Confere atributo, adicionais e ímpeto antes de rolar. Os valores voltam preenchidos na próxima. */
export function RollDialog({ ask, game, character, onRoll, onClose }: { ask: RollAsk; game: GameMode; character: Character; onRoll: (request: ActionRequest) => void; onClose: () => void }) {
  const { lang, t } = useI18n();
  const { valueOf, momentum } = character;
  const setup = ask.id ? setupOf(game, ask.id) : null;
  const stats = setup?.kind === 'action' ? setup.stats : ALL_STATS.filter((s) => s !== 'companion' && (s !== 'integrity' || game === 'starforged'));
  const [kind, setKind] = useState<ActionRequest['kind']>(setup?.kind ?? 'action');
  const [stat, setStat] = useState<Stat | 'none'>(() => {
    if (ask.stat) return ask.stat;
    return setup?.kind === 'action' && setup.highest ? stats.reduce((best, s) => (valueOf(s) > valueOf(best) ? s : best)) : stats[0];
  });
  const [adds, setAdds] = useState(0);
  const [progress, setProgress] = useState(0);

  const title = ask.id ? moveOf(game, ask.id, lang)!.title : t('roll.free');
  const name = stat === 'none' ? '' : t(`stat.${stat}`);
  const value = stat === 'none' ? 0 : valueOf(stat);
  const total = value + adds;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Fecha pelo próprio diálogo, que devolve o foco a quem o abriu.
    e.currentTarget.closest('dialog')?.close();
    const move = ask.id ? { id: ask.id, title: { pt: moveOf(game, ask.id, 'pt')!.title, en: moveOf(game, ask.id, 'en')!.title } } : undefined;
    onRoll(kind === 'progress'
      ? { move, kind, value: progress, adds: 0, momentum }
      : { move, kind, stat: stat === 'none' ? undefined : stat, value, adds, momentum });
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form className="roll-form" onSubmit={submit}>
        {!ask.id && <Choice<ActionRequest['kind']> legend={t('roll.kind')} name="roll-kind" value={kind} onChange={setKind} options={(['action', 'progress'] as const).map((k) => ({ value: k, label: t(`roll.kind.${k}`) }))} />}
        {kind === 'progress' ? (
          <fieldset className="choice roll-progress">
            <legend>{t('roll.score')}</legend>
            <div>
              {Array.from({ length: SCORE_MAX + 1 }, (_, n) => (
                <label key={n}><input type="radio" name="roll-score" checked={progress === n} onChange={() => setProgress(n)} /><span>{n}</span></label>
              ))}
            </div>
          </fieldset>
        ) : (
          <>
            <fieldset className="choice">
              <legend>{t('roll.stat')}</legend>
              <div className="choice-options">
                {stats.map((s) => (
                  <label key={s}><input type="radio" name="roll-stat" checked={stat === s} onChange={() => setStat(s)} /><span>{t(`stat.${s}`)} <b>{valueOf(s)}</b></span></label>
                ))}
                {!ask.id && <label><input type="radio" name="roll-stat" checked={stat === 'none'} onChange={() => setStat('none')} /><span>{t('roll.none')}</span></label>}
              </div>
            </fieldset>
            <div className="roll-lines">
              {stat !== 'none' && <Stepper label={t('roll.value', { stat: name })} value={value} min={0} max={SCORE_MAX} onChange={(n) => character.setStat(stat, n)} />}
              <Stepper label={t('roll.adds')} value={adds} min={-5} max={10} signed onChange={setAdds} />
              <Stepper label={t('roll.momentum')} value={momentum} min={MOMENTUM.min} max={MOMENTUM.max} signed onChange={character.setMomentum} />
            </div>
          </>
        )}
        <button type="submit" className="primary">
          <D10Icon /> {kind === 'progress' ? t('roll.rollProgress') : `${t('roll.roll')} d6 ${total < 0 ? '−' : '+'} ${Math.abs(total)}`}
        </button>
        {kind === 'action' && <p className="credits">{t('roll.saved')}</p>}
      </form>
    </Dialog>
  );
}

// Sob demanda: o botão do topo existe em toda tela, os textos dos movimentos não.
export default RollDialog;
