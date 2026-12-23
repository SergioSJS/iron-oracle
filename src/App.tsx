import { useEffect, useMemo, useRef, useState } from 'react';
import { FaCog, FaDiceD20, FaDungeon, FaListUl, FaSearch, FaTimes } from 'react-icons/fa';
import { ASK } from './components/ask';
import { ChangelogDialog } from './components/ChangelogDialog';
import { CollectionLinks, Home } from './components/Home';
import { OraclePage } from './components/OraclePage';
import type { OracleActions } from './components/OraclePage';
import { ReferenceDialog } from './components/ReferenceDialog';
import { ResultSheet } from './components/ResultSheet';
import { ResultsPanel } from './components/ResultsPanel';
import { SearchResults } from './components/SearchResults';
import { SettingsDialog } from './components/SettingsDialog';
import type { Appearance } from './components/SettingsDialog';
import { SiteView } from './components/SiteView';
import { REGIONS, nodes } from './engine/data';
import { search } from './engine/search';
import type { GameMode, Language, Region } from './engine/types';
import { I18nContext } from './i18n/context';
import { translate } from './i18n/strings';
import { parseIds } from './state/parse';
import { bool, oneOf, usePersisted } from './state/persisted';
import { useDice } from './state/useDice';
import { useDelve } from './state/useDelve';
import { useResults } from './state/useResults';
import { go, hrefFor, useRoute } from './state/useRoute';

const GAMES: Array<{ id: GameMode; label: string }> = [{ id: 'ironsworn', label: 'Ironsworn' }, { id: 'starforged', label: 'Starforged' }];
const browserLanguage: Language = navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
const parseDark = (v: unknown): Appearance | null => (v === true || v === 'dark' ? 'dark' : v === false || v === 'light' ? 'light' : null);

export default function App() {
  const [lang, setLang] = usePersisted<Language>('language', oneOf('pt', 'en'), browserLanguage);
  const [game, setGame] = usePersisted<GameMode>('gameMode', oneOf('ironsworn', 'starforged'), 'ironsworn');
  const [region, setRegion] = usePersisted<Region>('selectedRegion', oneOf(...REGIONS), 'terminus');
  const [appearance, setAppearance] = usePersisted<Appearance>('darkMode', parseDark, 'dark');
  const [delveOn, setDelveOn] = usePersisted<boolean>('showDelve', bool, true);
  const [favorites, setFavorites] = usePersisted<string[]>('oracle-favorites', parseIds, []);
  const [dice, setDice] = usePersisted<boolean>('dice3d', bool, !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [question, setQuestion] = useState('');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<'settings' | 'changelog' | { reference: string } | null>(null);
  const [docked, setDocked] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const route = useRoute();
  const { cast, rolling } = useDice(dice, game);
  const results = useResults(game, region, lang, cast);
  const delve = useDelve(lang, cast);
  const i18n = useMemo(() => ({ lang, t: (...args: Parameters<typeof translate> extends [Language, ...infer R] ? R : never) => translate(lang, ...args) }), [lang]);
  const { t } = i18n;

  const showSite = game === 'ironsworn' && delveOn;
  const oracle = route.view === 'oracle' ? nodes.get(route.id) : undefined;
  const oracleHere = oracle?.game === game && (delveOn || !oracle.delve) ? oracle : undefined;
  const view = route.view === 'site' && !showSite ? 'home' : route.view === 'oracle' && !oracleHere ? 'home' : route.view;
  const latest = results.entries[0];
  const hits = useMemo(() => (query.trim() ? search(query, game, delveOn, lang) : null), [query, game, delveOn, lang]);

  const roll = (id: string) => {
    const asked = ASK[game].some((a) => a.id === id) ? question.trim() : '';
    if (asked) setQuestion('');
    results.roll(id, () => setDocked(true), asked);
  };

  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang === 'pt' ? 'pt-BR' : 'en';
    el.dataset.game = game;
    el.dataset.appearance = appearance;
    document.title = `Iron Oracle: ${game === 'ironsworn' ? 'Ironsworn' : 'Starforged'}`;
    const ground = getComputedStyle(el).getPropertyValue('--ground').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground);
  }, [lang, game, appearance]);

  // Troca de tela: volta ao topo. Só quando a rota muda de fato.
  const place = view === 'oracle' ? oracleHere!.id : view;
  const lastPlace = useRef(place);
  useEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    window.scrollTo(0, 0);
    document.getElementById('page-title')?.focus({ preventScroll: true });
  }, [place]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (el.matches('select, textarea, input:not([type=radio]):not([type=checkbox])')) return;
      const ask = ASK[game][Number(e.key) - 1];
      if (ask) roll(ask.id);
      else if (e.key === '/') searchRef.current?.focus();
      else if (e.key.toLowerCase() === 'r' && latest) roll(latest.root.id);
      else if (e.key === 'Escape' && docked) setDocked(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const switchGame = (next: GameMode) => {
    setGame(next);
    setQuery('');
    setDocked(false);
    if (view !== 'results') go({ view: 'home' });
  };

  const actions: OracleActions = {
    region,
    latest: latest?.root,
    favorites,
    onFavorite: (id) => setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    onRoll: roll,
    onReference: (id) => setDialog({ reference: id }),
  };

  const clearSearch = () => setQuery('');
  const tab = (to: 'home' | 'results' | 'site', label: string, icon: React.ReactNode, active: boolean) => (
    <a href={hrefFor({ view: to })} aria-current={active ? 'page' : undefined} onClick={clearSearch}>{icon}<span>{label}</span></a>
  );

  return (
    <I18nContext.Provider value={i18n}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('nav.skip')}</a>
      <header className="top">
        <fieldset className="games">
          <legend className="sr-only">{t('settings.game')}</legend>
          {GAMES.map((g) => (
            <label key={g.id} className={`game game-${g.id}`}>
              <input type="radio" name="game" checked={game === g.id} onChange={() => switchGame(g.id)} />
              <span>{g.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="search">
          <FaSearch aria-hidden />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (view === 'results' && e.target.value) go({ view: 'home' });
            }}
            onKeyDown={(e) => e.key === 'Escape' && (clearSearch(), searchRef.current?.blur())}
            placeholder={t('search.placeholder')}
            aria-label={t('search.label')}
          />
          {query && <button type="button" className="icon-button" aria-label={t('search.clear')} onClick={clearSearch}><FaTimes aria-hidden /></button>}
        </div>
        {game === 'starforged' && (
          <label className="region">
            <span>{t('region.label')}</span>
            <select aria-label={t('region.label')} value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {REGIONS.map((r) => <option key={r} value={r}>{t(`region.${r}`)}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="icon-button settings-button" aria-label={t('settings.title')} title={t('settings.title')} onClick={() => setDialog('settings')}><FaCog aria-hidden /></button>
      </header>

      <div className={`layout view-${view}`}>
        <nav className="side" aria-label={t('home.tables')} onClick={(e) => (e.target as HTMLElement).closest('a') && clearSearch()}>
          <a className="side-home" href="#/" aria-current={view === 'home' ? 'page' : undefined}><FaDiceD20 aria-hidden /> {t('nav.home')}</a>
          {showSite && <a className="side-home" href="#/site" aria-current={view === 'site' ? 'page' : undefined}><FaDungeon aria-hidden /> {t('delve.title')}</a>}
          <CollectionLinks game={game} delve={delveOn} current={oracleHere?.id} />
        </nav>
        <main id="main" tabIndex={-1}>
          {hits ? (
            <SearchResults query={query} hits={hits} onRoll={roll} onOpen={clearSearch} />
          ) : view === 'oracle' ? (
            <OraclePage key={oracleHere!.id} id={oracleHere!.id} actions={actions} />
          ) : view === 'site' ? (
            <SiteView delve={delve} onReference={actions.onReference} />
          ) : (
            <Home game={game} delve={delveOn} question={question} onQuestion={setQuestion} actions={actions} />
          )}
        </main>
        <div className="aside"><ResultsPanel results={results} onReference={actions.onReference} /></div>
      </div>

      <div id="dice" aria-hidden />
      <p className="rolling" role="status">{rolling && t('results.rolling')}</p>

      <div className="bottom">
        <div aria-live="polite">
          {docked && latest && !rolling && view !== 'results' && view !== 'site' && (
            <ResultSheet key={latest.key} entry={latest} results={results} onReference={actions.onReference} onClose={() => setDocked(false)} />
          )}
        </div>
        <nav className="tabs" aria-label={t('nav.sections')}>
          {tab('home', t('nav.oracles'), <FaDiceD20 aria-hidden />, view === 'home' || view === 'oracle')}
          {tab('results', t('nav.results'), <FaListUl aria-hidden />, view === 'results')}
          {showSite && tab('site', t('nav.site'), <FaDungeon aria-hidden />, view === 'site')}
        </nav>
      </div>

      {dialog === 'settings' && (
        <SettingsDialog
          appearance={appearance}
          delve={delveOn}
          dice={dice}
          onDice={setDice}
          onLanguage={setLang}
          onAppearance={setAppearance}
          onDelve={setDelveOn}
          onChangelog={() => setDialog('changelog')}
          onClose={() => setDialog((d) => (d === 'settings' ? null : d))}
        />
      )}
      {dialog === 'changelog' && <ChangelogDialog onClose={() => setDialog(null)} />}
      {dialog && typeof dialog === 'object' && <ReferenceDialog id={dialog.reference} onClose={() => setDialog(null)} />}
    </I18nContext.Provider>
  );
}
