import { FaCheck, FaCheckDouble, FaTimes } from 'react-icons/fa';
import type { ActionOutcome } from '../engine/action';
import { useI18n } from '../i18n/context';
import { ActionDie, ChallengeDie } from './RolledDie';

const GLYPH = { strong_hit: FaCheckDouble, weak_hit: FaCheck, miss: FaTimes };

export function OutcomePill({ outcome }: { outcome: ActionOutcome }) {
  const { t } = useI18n();
  const Glyph = GLYPH[outcome];
  return <p className="action-outcome"><Glyph aria-hidden /> {t(`delve.${outcome}`)}</p>;
}

interface DiceProps {
  action?: number;
  cancelled?: boolean;
  /** Atributo e adicionais somados ao dado de ação. */
  mods?: number[];
  /** Pontuação que o ímpeto queimado substituiu. */
  replaced?: number;
  score?: number;
  challenge: [number, number];
  outcome: ActionOutcome;
}

/** A conta em dados. Só para os olhos: quem usa põe o texto equivalente ao lado. */
export function DiceLine({ action, cancelled = false, mods = [], replaced, score, challenge, outcome }: DiceProps) {
  const { t } = useI18n();
  // No sucesso parcial, o dado vencido é sempre o menor.
  const beaten = (n: number) => outcome === 'strong_hit' || (outcome === 'weak_hit' && n === Math.min(...challenge));
  return (
    <div className="action-dice" aria-hidden>
      {action !== undefined && (
        <>
          <ActionDie value={action} cancelled={cancelled} />
          {mods.map((n, i) => <span key={i}>{n < 0 ? `−${-n}` : `+${n}`}</span>)}
          <span>=</span>
        </>
      )}
      {replaced !== undefined && <s>{replaced}</s>}
      {score !== undefined && <><strong>{score}</strong> <span className="action-versus">{t('roll.versus')}</span></>}
      <span className="action-pair">
        <ChallengeDie value={challenge[0]} beaten={beaten(challenge[0])} tilt={-8} />
        <ChallengeDie value={challenge[1]} beaten={beaten(challenge[1])} tilt={10} />
      </span>
    </div>
  );
}
