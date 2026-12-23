import type { GameMode } from '../engine/types';
import { nameOf } from '../engine/text';
import { useI18n } from '../i18n/context';
import { ASK } from './ask';
import { Scene } from './Scene';

export function AskBar({ game, question, onQuestion, onRoll }: { game: GameMode; question: string; onQuestion: (q: string) => void; onRoll: (id: string) => void }) {
  const { lang, t } = useI18n();
  return (
    <section className="ask" aria-labelledby="ask-title">
      <Scene game={game} className="scene-home">
        <h2 id="ask-title">{t('ask.title')}</h2>
        <input className="ask-question" value={question} maxLength={200} onChange={(e) => onQuestion(e.target.value)} aria-label={t('ask.question')} placeholder={t('ask.placeholder')} />
      </Scene>
      <div className="ask-row">
        {ASK[game].map(({ id, yes }) => (
          <button type="button" key={id} className="ask-button" onClick={() => onRoll(id)}>
            <span className="ask-name">{nameOf(id, lang)}</span>
            <span className="ask-odds">{yes}% <span className="ask-yes">{t('ask.yes')}</span></span>
            <span className="ask-meter" aria-hidden><span style={{ width: `${yes}%` }} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
