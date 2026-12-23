import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/context';
import type { Impact } from '../state/useImpact';
import { playEmbers } from './embers';
import { ChallengeDie } from './RolledDie';
import './impact.css';

/** Fogo da forja: sobe no sucesso, apaga na falha. Só enfeite: não recebe clique nem é lido em voz alta. */
export function ImpactLayer({ impact }: { impact: Impact }) {
  const { t } = useI18n();
  const { outcome, word, match } = impact;
  const canvas = useRef<HTMLCanvasElement>(null);
  const matched = match !== undefined;
  useEffect(() => playEmbers(canvas.current!, outcome, matched), [outcome, matched]);

  return (
    <div className={`impact impact-${outcome}${matched ? ' impact-match' : ''}`} aria-hidden>
      <div className="impact-light" />
      {matched && <div className="impact-halo" />}
      <canvas ref={canvas} />
      {matched && (
        <div className="impact-center">
          <div className="impact-dice">
            <ChallengeDie value={match} beaten={outcome !== 'miss'} tilt={-8} />
            <ChallengeDie value={match} beaten={outcome !== 'miss'} tilt={10} />
          </div>
          <p>{t(word)} <small>{t('impact.match')}</small></p>
        </div>
      )}
    </div>
  );
}
