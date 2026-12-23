import { useEffect, useRef, useState } from 'react';
import { FaFlagCheckered, FaMinus, FaPen, FaPlus } from 'react-icons/fa';
import { GiDeathSkull, GiMountainCave, GiOpenTreasureChest, GiThirdEye, GiTreasureMap } from 'react-icons/gi';
import { siteDomains, siteThemes } from '../engine/data';
import type { SiteCard } from '../engine/data';
import { RANKS, STATS, TICKS } from '../engine/delve';
import type { DelveEntry, DelveStat, Site, SiteRank } from '../engine/delve';
import { randomSiteKeys } from '../engine/recipes';
import { cardName, cardText } from '../engine/text';
import { useI18n } from '../i18n/context';
import type { StringKey } from '../i18n/strings';
import { usePersisted } from '../state/persisted';
import type { Delve } from '../state/useDelve';
import { D10Icon } from './D10Icon';
import { CollectionList } from './Home';
import { DiceLine, OutcomePill } from './Outcome';
import { ResultNode } from './ResultNode';
import { Scene } from './Scene';
import { SetList } from './SetList';
import { Choice } from './SettingsDialog';

function CardSelect({ label, cards, value, onChange }: { label: string; cards: Map<string, SiteCard>; value: string; onChange: (key: string) => void }) {
  const { lang, t } = useI18n();
  const option = ([key, c]: [string, SiteCard]) => <option key={key} value={key}>{cardName(c, lang)}</option>;
  const list = [...cards].sort((a, b) => cardName(a[1], lang).localeCompare(cardName(b[1], lang), lang));
  const extra = list.filter(([, c]) => c.custom);
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <optgroup label={t('delve.official')}>{list.filter(([, c]) => !c.custom).map(option)}</optgroup>
        {extra.length > 0 && <optgroup label={t('delve.custom')}>{extra.map(option)}</optgroup>}
      </select>
      <small>{cardText(cards.get(value)!, lang)}</small>
    </label>
  );
}

/** Quanto a trilha anda a cada progresso: caixas inteiras ou riscos. */
function paceOf(rank: SiteRank): [StringKey, { n: number }] {
  const ticks = TICKS[rank];
  if (ticks >= 4) return [ticks === 4 ? 'delve.box' : 'delve.boxes', { n: ticks / 4 }];
  return [ticks === 1 ? 'delve.tick' : 'delve.ticks.each', { n: ticks }];
}

function SiteForm({ draft, onDraft, onSave, onCancel }: { draft: Site; onDraft: (s: Site) => void; onSave: () => void; onCancel?: () => void }) {
  const { t } = useI18n();
  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="field-pair">
        <CardSelect label={t('delve.theme')} cards={siteThemes} value={draft.theme} onChange={(theme) => onDraft({ ...draft, theme })} />
        <CardSelect label={t('delve.domain')} cards={siteDomains} value={draft.domain} onChange={(domain) => onDraft({ ...draft, domain })} />
      </div>
      <div className="even even-ranks">
        <Choice<SiteRank> legend={t('delve.rank')} name="rank" value={draft.rank} onChange={(rank) => onDraft({ ...draft, rank })} options={RANKS.map((r) => ({ value: r, label: t(`delve.rank.${r}`) }))} />
        <p className="panel-hint">{t(...paceOf(draft.rank))}</p>
      </div>
      <div className="site-go">
        <button type="submit" className="primary"><GiMountainCave aria-hidden /> {t(onCancel ? 'delve.save' : 'delve.start')}</button>
        <button type="button" className="secondary" onClick={() => onDraft({ ...draft, ...randomSiteKeys({ region: 'terminus' }) })}><D10Icon /> {t('delve.random')}</button>
      </div>
      {onCancel && <button type="button" className="text-button" onClick={onCancel}>{t('close')}</button>}
    </form>
  );
}

function ProgressTrack({ site, onAdvance }: { site: Site; onAdvance: (n: number) => void }) {
  const { t } = useI18n();
  const step = TICKS[site.rank];
  return (
    <div className="track">
      <button type="button" className="icon-button" aria-label={t('delve.progress.remove')} disabled={site.progress === 0} onClick={() => onAdvance(-step)}><FaMinus aria-hidden /></button>
      <div className="track-boxes" role="img" aria-label={t('delve.progress.value', { boxes: Math.floor(site.progress / 4), ticks: site.progress })}>
        {Array.from({ length: 10 }, (_, i) => {
          const n = Math.max(0, Math.min(4, site.progress - i * 4));
          return (
            <svg key={i} viewBox="0 0 20 20" className="track-box" aria-hidden>
              {['M4 4L16 16', 'M16 4L4 16', 'M10 3V17', 'M3 10H17'].slice(0, n).map((d) => <path key={d} d={d} />)}
            </svg>
          );
        })}
      </div>
      <button type="button" className="icon-button" aria-label={t('delve.progress.add')} disabled={site.progress >= 40} onClick={() => onAdvance(step)}><FaPlus aria-hidden /></button>
    </div>
  );
}

function Entry({ entry, delve, latest, onReference }: { entry: DelveEntry; delve: Delve; latest: boolean; onReference: (id: string) => void }) {
  const { t } = useI18n();
  const title: Record<DelveEntry['kind'], StringKey> = {
    delve: 'delve.roll', oracle: 'delve.oracles', objective: 'delve.objective', feature: 'delve.feature', danger: 'delve.danger', opportunity: 'delve.opportunity',
  };
  const { action, bonus = 0, challenge, outcome } = entry;
  const score = entry.score ?? (action === undefined ? undefined : action + bonus);
  const match = challenge && challenge[0] === challenge[1];
  return (
    <article className={latest ? 'result result-latest' : 'result'}>
      {outcome && challenge && (
        <header className={`action action-${outcome}`}>
          <p className="node-name">{t(title[entry.kind])}{entry.stat && ` +${t(`delve.stat.${entry.stat}`)}`}</p>
          <div className="site-outcome">
            <OutcomePill outcome={outcome} />
            {entry.ticks > 0 && <strong>{t('delve.ticks', { n: entry.ticks / 4 })}</strong>}
          </div>
          <p className="sr-only">
            {action !== undefined ? t('delve.dice', { action, bonus, score: score!, a: challenge[0], b: challenge[1] }) : score === undefined ? challenge.join(' / ') : t('delve.objective.dice', { score, a: challenge[0], b: challenge[1] })}
          </p>
          <DiceLine action={action} mods={action === undefined ? [] : [bonus]} score={score} challenge={challenge} outcome={outcome} />
          {match && <p className="action-match">{t('ask.match')}</p>}
        </header>
      )}
      {entry.kind === 'objective' && entry.outcome && <p>{t(`delve.objective.${entry.outcome}`)}</p>}
      {entry.results.map((n, i) => (
        <ResultNode key={i} node={n} lead={latest && !outcome} inert={n.id.includes('/delve_the_depths/')} onReference={onReference} onFollow={(path, target, from) => delve.follow(entry, i, path, target, from)} />
      ))}
      {entry.choice && (
        <div className="button-row" role="group" aria-label={t('delve.choice')}>
          <button type="button" className="primary" onClick={() => delve.choose(entry, 'progress')}>{t('delve.choice.progress')}</button>
          <button type="button" className="primary" onClick={() => delve.choose(entry, 'opportunity')}>{t('delve.choice.opportunity')}</button>
        </div>
      )}
    </article>
  );
}

const parseStats = (v: unknown) => {
  const raw = v as { stat?: DelveStat; bonus?: Record<DelveStat, number> } | null;
  return raw?.stat && STATS.includes(raw.stat) && raw.bonus && STATS.every((s) => Number.isInteger(raw.bonus![s])) ? { stat: raw.stat, bonus: raw.bonus } : null;
};

const NEW_SITE: Site = { theme: 'ancient', domain: 'barrow', rank: 'dangerous', progress: 0 };

export function SiteView({ delve, onReference }: { delve: Delve; onReference: (id: string) => void }) {
  const { lang, t } = useI18n();
  const { site, log } = delve;
  const [draft, setDraft] = useState<Site | null>(site ? null : NEW_SITE);
  const [{ stat, bonus }, setStats] = usePersisted('delveStats', parseStats, { stat: 'wits' as DelveStat, bonus: { edge: 2, shadow: 2, wits: 2 } });
  const setBonus = (n: number) => setStats({ stat, bonus: { ...bonus, [stat]: Math.max(0, Math.min(5, n)) } });
  const waiting = log.some((e) => e.choice);

  // Traz a jogada nova para a tela; ao abrir a página, não mexe na rolagem.
  const logRef = useRef<HTMLElement>(null);
  const newest = log[0]?.key;
  const seen = useRef(newest);
  useEffect(() => {
    if (seen.current === newest) return;
    seen.current = newest;
    logRef.current?.querySelector('.result')?.scrollIntoView({ block: 'nearest' });
  }, [newest]);

  const shown = draft ?? site ?? NEW_SITE;
  const theme = siteThemes.get(shown.theme)!;
  const domain = siteDomains.get(shown.domain)!;
  const place = `${cardName(domain, lang)} + ${cardName(theme, lang)}`;
  const editing = !!site && !!draft;
  const leave = () => {
    delve.leave();
    setDraft(NEW_SITE);
  };
  const restore = () => {
    delve.restore();
    setDraft(null);
  };
  const save = () => {
    delve.begin({ ...shown, progress: site?.progress ?? 0 });
    setDraft(null);
  };

  return (
    <section className={site || log.length ? 'page site site-run' : 'page site'}>
      <Scene game="site" className="scene-site">
        <div>
          {site ? <h1 id="page-title" tabIndex={-1}>{place}</h1> : <><h1 id="page-title" tabIndex={-1}>{t('delve.title')}</h1><p className="site-place">{place}</p></>}
          <p className="site-summary">{[domain, theme].map((c) => `${cardText(c, lang).replace(/\.$/, '')}.`).join(' ')}</p>
        </div>
        {site && (
          <div className="site-tools">
            <button type="button" aria-expanded={editing} onClick={() => setDraft(draft ? null : site)}><FaPen aria-hidden /> {t('delve.edit')}</button>
            <button type="button" onClick={leave}><FaFlagCheckered aria-hidden /> {t('delve.leave')}</button>
          </div>
        )}
      </Scene>

      <div className="site-controls">
        {delve.canUndo && !site && (
          <p className="notice" role="status">{t('delve.left')} <button type="button" className="link" onClick={restore}>{t('results.undo')}</button></p>
        )}
        {(draft || !site) && <SiteForm draft={shown} onDraft={setDraft} onSave={save} onCancel={site ? () => setDraft(null) : undefined} />}
        {site && (
          <>
            <section className="panel">
              <header className="panel-head">
                <h2>{t('delve.progress')}</h2>
                <p><strong>{t(`delve.rank.${site.rank}`)}</strong> {t(...paceOf(site.rank))}</p>
              </header>
              <ProgressTrack site={site} onAdvance={delve.advance} />
              <button type="button" className="secondary" onClick={delve.objective}><GiTreasureMap aria-hidden /> {t('delve.objective')}</button>
            </section>
            <section className="panel">
              <div className="even">
                <Choice<DelveStat> legend={t('delve.stat')} name="stat" value={stat} onChange={(s) => setStats({ stat: s, bonus })} options={STATS.map((s) => ({ value: s, label: `${t(`delve.stat.${s}`)} ${bonus[s]}`, hint: t(`delve.stat.${s}.hint`) }))} />
              </div>
              <div className="roll-line" role="group" aria-label={t('delve.bonus')}>
                <span>{t('roll.value', { stat: t(`delve.stat.${stat}`) })}</span>
                <div className="stepper">
                  <button type="button" className="icon-button" aria-label={t('delve.less')} disabled={bonus[stat] <= 0} onClick={() => setBonus(bonus[stat] - 1)}><FaMinus aria-hidden /></button>
                  <output>+{bonus[stat]}</output>
                  <button type="button" className="icon-button" aria-label={t('delve.more')} disabled={bonus[stat] >= 5} onClick={() => setBonus(bonus[stat] + 1)}><FaPlus aria-hidden /></button>
                </div>
              </div>
              <button type="button" className="primary" disabled={waiting} onClick={() => delve.delve(stat, bonus[stat])}><D10Icon /> {t('delve.roll')}</button>
              <div className="site-also" role="group" aria-label={t('delve.roll.also')}>
                <button type="button" className="chip" onClick={delve.feature}><GiThirdEye aria-hidden /> {t('delve.feature')}</button>
                <button type="button" className="chip" onClick={delve.danger}><GiDeathSkull aria-hidden /> {t('delve.danger')}</button>
                <button type="button" className="chip" onClick={delve.opportunity}><GiOpenTreasureChest aria-hidden /> {t('delve.opportunity')}</button>
              </div>
            </section>
          </>
        )}
      </div>

      {(site || log.length > 0) && (
        <section className="site-log" ref={logRef}>
          <h2>{t('delve.log')}</h2>
          {log.length === 0 ? <p className="empty">{t('delve.log.empty')}</p> : (
            <div aria-live="polite">{log.map((e, i) => <Entry key={e.key} entry={e} delve={delve} latest={i === 0} onReference={onReference} />)}</div>
          )}
        </section>
      )}

      <section className="site-oracles">
        <h2>{t('delve.oracles')} <small>{t('delve.oracles.hint')}</small></h2>
        <SetList game="ironsworn" delve onRoll={delve.oracle} />
        <nav className="home-tables category-grid" aria-label={t('delve.oracles')}><CollectionList game="ironsworn" delve /></nav>
      </section>
    </section>
  );
}
