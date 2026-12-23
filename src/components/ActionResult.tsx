import { FaFire, FaRedo, FaTimes } from 'react-icons/fa';
import { MOMENTUM, burnOutcome, isCancelled, resultOf, rolledScore, scoreOf } from '../engine/action';
import { actionMath, actionTitle } from '../engine/text';
import type { MoveEntry } from '../engine/types';
import { useI18n } from '../i18n/context';
import type { Character } from '../state/useCharacter';
import type { Results } from '../state/useResults';
import { hrefFor } from '../state/useRoute';
import { DiceLine, OutcomePill } from './Outcome';

interface Props {
  entry: MoveEntry;
  results: Results;
  character: Character;
  /** Só a última jogada ainda pode queimar ímpeto. */
  latest: boolean;
  onRemove?: () => void;
}

const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

/** Resultado de um movimento: o que saiu, os dados e o que ainda dá para fazer. */
export function ActionResult({ entry, results, character, latest, onRemove }: Props) {
  const { lang, t } = useI18n();
  const { roll } = entry;
  const outcome = resultOf(roll);
  const title = actionTitle(roll, lang);
  const [a, b] = roll.challenge;
  const { momentum } = character;
  const better = latest ? burnOutcome(roll, momentum) : null;

  const burn = () => {
    results.burn(entry, momentum);
    character.setMomentum(MOMENTUM.reset);
  };

  return (
    <div className={`action action-${outcome}`}>
      <div className="action-head">
        <p className="node-name">
          {roll.move ? <a href={hrefFor({ view: 'moves', game: entry.game, id: roll.move.id })}>{title}</a> : title}
          {roll.stat && ` +${t(`stat.${roll.stat}`)}`}
        </p>
        <div className="node-actions">
          <button type="button" className="icon-button" aria-label={t('results.rerollNamed', { name: title })} title={t('results.reroll')} onClick={() => results.rerollMove(entry, momentum)}><FaRedo aria-hidden /></button>
          {onRemove && <button type="button" className="icon-button" aria-label={`${t('results.remove')}: ${title}`} title={t('results.remove')} onClick={onRemove}><FaTimes aria-hidden /></button>}
        </div>
      </div>
      <OutcomePill outcome={outcome} />
      <p className="sr-only">{actionMath(roll, lang)}</p>
      <DiceLine
        action={roll.action}
        cancelled={isCancelled(roll)}
        mods={[...(roll.stat ? [roll.value] : []), ...(roll.adds ? [roll.adds] : [])]}
        replaced={roll.burned === undefined ? undefined : rolledScore(roll)}
        score={scoreOf(roll)}
        challenge={roll.challenge}
        outcome={outcome}
      />
      {isCancelled(roll) && <p className="action-note">{t('roll.cancelled', { n: signed(roll.momentum) })}</p>}
      {roll.burned !== undefined && <p className="action-note">{t('roll.burned', { n: signed(roll.burned) })}{latest && ` ${t('roll.reset')}`}</p>}
      {a === b && <p className="action-match">{t('ask.match')}</p>}
      {better && (
        <button type="button" className="secondary action-burn" onClick={burn}><FaFire aria-hidden /> {t('roll.burn', { n: signed(momentum), outcome: t(`delve.${better}`) })}</button>
      )}
    </div>
  );
}
