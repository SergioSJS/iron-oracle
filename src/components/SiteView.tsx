import { useEffect, useRef, useState } from 'react';
import { FaMinus, FaPlus } from 'react-icons/fa';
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
import { ResultNode } from './ResultNode';
import { Scene } from './Scene';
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

function SiteForm({ site, onSave, onCancel }: { site: Site | null; onSave: (s: Site) => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<Site>(site ?? { theme: 'ancient', domain: 'barrow', rank: 'dangerous', progress: 0 });
  return (
    <form className="site-form" onSubmit={(e) => { e.preventDefault(); onSave({ ...draft, progress: site?.progress ?? 0 }); }}>
      {!site && <p>{t('delve.intro')}</p>}
      <div className="field-pair">
        <CardSelect label={t('delve.theme')} cards={siteThemes} value={draft.theme} onChange={(theme) => setDraft({ ...draft, theme })} />
        <CardSelect label={t('delve.domain')} cards={siteDomains} value={draft.domain} onChange={(domain) => setDraft({ ...draft, domain })} />
      </div>
      <Choice<SiteRank> legend={t('delve.rank')} name="rank" value={draft.rank} onChange={(rank) => setDraft({ ...draft, rank })} options={RANKS.map((r) => ({ value: r, label: t(`delve.rank.${r}`) }))} />
      <div className="button-row">
        <button type="submit" className="primary">{t(site ? 'delve.save' : 'delve.start')}</button>
        <button type="button" className="secondary" onClick={() => setDraft({ ...draft, ...randomSiteKeys({ region: 'terminus' }) })}>{t('delve.random')}</button>
        {onCancel && <button type="button" className="text-button" onClick={onCancel}>{t('close')}</button>}
      </div>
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
    delve: 'delve.roll', objective: 'delve.objective', feature: 'delve.feature', danger: 'delve.danger', opportunity: 'delve.opportunity',
  };
  const [a, b] = entry.challenge ?? [0, 0];
  return (
    <article className={latest ? 'result result-latest' : 'result'}>
      {entry.outcome && entry.challenge && (
        <header className={`outcome outcome-${entry.outcome}`}>
          <strong>{t(`delve.${entry.outcome}`)}</strong>
          <span>
            {t(title[entry.kind])}
            {entry.stat && ` (${t(`delve.stat.${entry.stat}`)})`}
          </span>
          <span className="outcome-dice">
            {entry.kind === 'delve' ? t('delve.dice', { action: entry.action!, bonus: entry.bonus!, score: entry.action! + entry.bonus!, a, b }) : `${a} / ${b}`}
            {a === b && ` (${t('delve.match')})`}
          </span>
          {entry.ticks > 0 && <span>{t('delve.ticks', { n: entry.ticks / 4 })}</span>}
        </header>
      )}
      {entry.kind === 'objective' && entry.outcome && <p>{t(`delve.objective.${entry.outcome}`)}</p>}
      {entry.results.map((n, i) => (
        <ResultNode key={i} node={n} inert={n.id.includes('/delve_the_depths/')} onReference={onReference} onFollow={(path, target, from) => delve.follow(entry, i, path, target, from)} />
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

export function SiteView({ delve, onReference }: { delve: Delve; onReference: (id: string) => void }) {
  const { lang, t } = useI18n();
  const { site, log } = delve;
  const [editing, setEditing] = useState(false);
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

  if (!site) {
    return (
      <section className="page site">
        <Scene game="ironsworn" className="scene-page"><h1 id="page-title" tabIndex={-1}>{t('delve.title')}</h1></Scene>
        {delve.canUndo && (
          <p className="notice" role="status">{t('delve.left')} <button type="button" className="link" onClick={delve.restore}>{t('results.undo')}</button></p>
        )}
        <SiteForm key="new" site={null} onSave={delve.begin} />
      </section>
    );
  }

  const theme = siteThemes.get(site.theme)!;
  const domain = siteDomains.get(site.domain)!;
  return (
    <section className="page site site-run">
      <Scene game="ironsworn" className="scene-page"><h1 id="page-title" tabIndex={-1}>{cardName(domain, lang)} + {cardName(theme, lang)}</h1></Scene>
      <div className="site-controls">
      <header className="section-head">
        <p className="site-summary">{cardText(domain, lang)}. {cardText(theme, lang)}.</p>
        <div className="head-actions">
          <button type="button" className="text-button" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('delve.edit')}</button>
          <button type="button" className="text-button" onClick={delve.leave}>{t('delve.leave')}</button>
        </div>
      </header>
      {editing && <SiteForm key="edit" site={site} onSave={(s) => { delve.begin(s); setEditing(false); }} onCancel={() => setEditing(false)} />}
      <h2>{t('delve.progress')} <small>{t('delve.rank')}: {t(`delve.rank.${site.rank}`)}</small></h2>
      <ProgressTrack site={site} onAdvance={delve.advance} />
      <Choice<DelveStat> legend={t('delve.stat')} name="stat" value={stat} onChange={(s) => setStats({ stat: s, bonus })} options={STATS.map((s) => ({ value: s, label: t(`delve.stat.${s}`), hint: t(`delve.stat.${s}.hint`) }))} />
      <div className="stat-line">
        <div className="stepper" role="group" aria-label={t('delve.bonus')}>
          <button type="button" className="icon-button" aria-label={t('delve.less')} disabled={bonus[stat] <= 0} onClick={() => setBonus(bonus[stat] - 1)}><FaMinus aria-hidden /></button>
          <output>+{bonus[stat]}</output>
          <button type="button" className="icon-button" aria-label={t('delve.more')} disabled={bonus[stat] >= 5} onClick={() => setBonus(bonus[stat] + 1)}><FaPlus aria-hidden /></button>
        </div>
        <button type="button" className="primary" disabled={waiting} onClick={() => delve.delve(stat, bonus[stat])}><D10Icon /> {t('delve.roll')}</button>
      </div>
      <div className="chips">
        <button type="button" className="chip" onClick={delve.feature}>{t('delve.feature')}</button>
        <button type="button" className="chip" onClick={delve.danger}>{t('delve.danger')}</button>
        <button type="button" className="chip" onClick={delve.opportunity}>{t('delve.opportunity')}</button>
        <button type="button" className="chip" onClick={delve.objective}>{t('delve.objective')}</button>
      </div>
      </div>
      <section className="site-log" ref={logRef}>
      <h2>{t('delve.log')}</h2>
      {log.length === 0 ? <p className="empty">{t('delve.log.empty')}</p> : (
        <div aria-live="polite">{log.map((e, i) => <Entry key={e.key} entry={e} delve={delve} latest={i === 0} onReference={onReference} />)}</div>
      )}
      </section>
    </section>
  );
}
