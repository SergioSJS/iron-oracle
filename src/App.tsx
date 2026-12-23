import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { FaBookOpen, FaCog, FaDungeon, FaListUl, FaSearch, FaStar, FaTimes } from 'react-icons/fa';
import { ASK } from './components/ask';
import { D10Icon } from './components/D10Icon';
import { ChangelogDialog } from './components/ChangelogDialog';
import { FavoritesPage } from './components/Favorites';
import { CollectionLinks, Home } from './components/Home';
import { ImpactLayer } from './components/ImpactLayer';
import { OraclePage } from './components/OraclePage';
import type { OracleActions } from './components/OraclePage';
import { ReferenceDialog } from './components/ReferenceDialog';
import { MoveDice } from './components/RolledDie';
import { ResultSheet } from './components/ResultSheet';
import { ResultsPanel } from './components/ResultsPanel';
import { SearchResults } from './components/SearchResults';
import { SettingsDialog } from './components/SettingsDialog';
import { TileLinks } from './components/TileLinks';
import { FAVORITES_COLOR, HOME_COLOR, ORACLE_COLOR } from './components/tint';
import type { ActionRequest } from './engine/action';
import type { Appearance } from './components/SettingsDialog';
import { SiteView } from './components/SiteView';
import { REGIONS, nodes } from './engine/data';
import { search } from './engine/search';
import type { GameMode, Language, Region } from './engine/types';
import { I18nContext } from './i18n/context';
import { translate } from './i18n/strings';
import { parseIds } from './state/parse';
import { bool, oneOf, usePersisted } from './state/persisted';
import { useCharacter } from './state/useCharacter';
import { colorFor, firstDiceColor, parseDiceColor } from './state/diceColor';
import type { DiceColor } from './state/diceColor';
import { useDice } from './state/useDice';
import { playSound } from './state/sound';
import { useDelve } from './state/useDelve';
import { useImpact } from './state/useImpact';
import { useResults } from './state/useResults';
import { go, hrefFor, useRoute } from './state/useRoute';

// Movimentos é um módulo à parte: só carrega quando alguém o abre.
const MovesView = lazy(() => import('./moves/MovesView'));
const MovesNav = lazy(() => import('./moves/MovesNav'));
const RollDialog = lazy(() => import('./moves/RollDialog'));

type Module = 'moves' | 'oracles';
const GAMES: Array<{ id: GameMode; label: string }> = [{ id: 'ironsworn', label: 'Ironsworn' }, { id: 'starforged', label: 'Starforged' }];
/** A primeira tela de cada lado. */
const startOf = (game: GameMode): Record<Module, string> => ({ moves: hrefFor({ view: 'moves', game }), oracles: hrefFor({ view: 'home' }) });
const browserLanguage: Language = navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
const parseDark = (v: unknown): Appearance | null => (v === true || v === 'dark' ? 'dark' : v === false || v === 'light' ? 'light' : null);

export default function App() {
  const [lang, setLang] = usePersisted<Language>('language', oneOf('pt', 'en'), browserLanguage);
  const [game, setGame] = usePersisted<GameMode>('gameMode', oneOf('ironsworn', 'starforged'), 'ironsworn');
  const [region, setRegion] = usePersisted<Region>('selectedRegion', oneOf(...REGIONS), 'terminus');
  const [appearance, setAppearance] = usePersisted<Appearance>('darkMode', parseDark, 'dark');
  const [delveOn, setDelveOn] = usePersisted<boolean>('showDelve', bool, true);
  const [favorites, setFavorites] = usePersisted<string[]>('oracle-favorites', parseIds, []);
  const [dice, setDice] = usePersisted<boolean>('dice3d', bool, false);
  const [diceOnSets, setDiceOnSets] = usePersisted<boolean>('dice3dSets', bool, false);
  const [diceColor, setDiceColor] = usePersisted<DiceColor>('diceColor', parseDiceColor, firstDiceColor());
  const [effects, setEffects] = usePersisted<boolean>('effects', bool, true);
  const [sound, setSound] = usePersisted<boolean>('sound', bool, false);
  const [question, setQuestion] = useState('');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<'settings' | 'changelog' | { reference: string } | null>(null);
  const [docked, setDocked] = useState(false);
  const [freeRoll, setFreeRoll] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const route = useRoute();
  // O endereço manda no jogo: um link compartilhado abre no jogo certo.
  const oracle = route.view === 'oracle' ? nodes.get(route.id) : undefined;
  const linked = route.view === 'moves' ? route.game : route.view === 'site' ? 'ironsworn' : oracle?.game;
  const changing = linked && linked !== game;
  if (changing) setGame(linked);
  const { cast, rolling } = useDice(dice, diceOnSets, colorFor(diceColor, game), sound);
  const { impact, strike } = useImpact(effects, sound);
  const results = useResults(game, region, lang, cast, strike);
  const character = useCharacter(game);
  const delve = useDelve(lang, cast, strike);
  const i18n = useMemo(() => ({ lang, t: (...args: Parameters<typeof translate> extends [Language, ...infer R] ? R : never) => translate(lang, ...args) }), [lang]);
  const { t } = i18n;

  const showSite = game === 'ironsworn' && delveOn;
  const oracleHere = oracle?.game === game ? oracle : undefined;
  const view = route.view === 'site' && !showSite ? 'home' : route.view === 'oracle' && !oracleHere ? 'home' : route.view;
  // Resultados é dos dois lados; o resto pertence a um. Cada lado lembra a última tela aberta.
  const [module, setModule] = useState<Module>(view === 'moves' ? 'moves' : 'oracles');
  const [spots, setSpots] = useState(() => startOf(linked ?? game));
  const inside: Module | null = view === 'results' ? null : view === 'moves' ? 'moves' : 'oracles';
  if (inside && inside !== module) setModule(inside);
  if (inside && (changing || spots[inside] !== hrefFor(route))) setSpots({ ...(changing ? startOf(linked) : spots), [inside]: hrefFor(route) });
  const inMoves = module === 'moves';
  const movesId = route.view === 'moves' ? route.id : undefined;
  const latest = results.entries[0];
  const rollMove = (request: ActionRequest) => results.rollMove(request, () => setDocked(true));
  const rollLatestAgain = () => ('roll' in latest ? rollMove({ ...latest.roll, momentum: character.momentum }) : roll(latest.root.id));
  const hits = useMemo(() => (query.trim() && !inMoves ? search(query, game, delveOn, lang) : null), [query, inMoves, game, delveOn, lang]);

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

  // Tela aberta por clique começa no topo. Voltar, trocar de lado ou retornar à lista retoma a rolagem.
  const place = view === 'oracle' ? oracleHere!.id : view === 'moves' ? hrefFor(route) : view;
  const last = useRef({ place, module });
  const scrolls = useRef(new Map<string, number>());
  const clicked = useRef(false);
  const keep = useRef(false);
  useEffect(() => {
    const onScroll = () => scrolls.current.set(last.current.place, window.scrollY);
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      // Só clique que troca de tela conta: fechar a folha não pode afetar o próximo "voltar".
      const link = el.closest<HTMLAnchorElement>('a[href^="#/"]');
      clicked.current = !!el.closest('.game') || (!!link && link.hash !== window.location.hash);
      keep.current = !!link?.closest('[data-keep-scroll]');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('click', onClick, true);
    };
  }, []);
  useEffect(() => {
    const from = last.current;
    if (from.place === place) return;
    last.current = { place, module };
    const resume = !clicked.current || from.module !== module || from.place === 'results' || (route.view === 'moves' && !route.id);
    // No desktop o movimento abre ao lado da lista, que não sai do lugar.
    const beside = keep.current && matchMedia('(min-width: 64rem)').matches;
    clicked.current = false;
    keep.current = false;
    if (!beside) window.scrollTo(0, resume ? (scrolls.current.get(place) ?? 0) : 0);
    document.getElementById('page-title')?.focus({ preventScroll: true });
  }, [place, module, route]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (el.matches('select, textarea, input:not([type=radio]):not([type=checkbox])')) return;
      const ask = ASK[game][Number(e.key) - 1];
      if (ask) roll(ask.id);
      else if (e.key === '/') searchRef.current?.focus();
      else if (e.key.toLowerCase() === 'r' && latest) rollLatestAgain();
      else if (e.key === 'Escape' && docked) setDocked(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const switchGame = (next: GameMode) => {
    // Primeiro a rota: a tela de antes ainda pediria o jogo anterior.
    if (inside) go(inside === 'moves' ? { view: 'moves', game: next } : { view: 'home' });
    setGame(next);
    setQuery('');
    setDocked(false);
    setSpots(startOf(next));
  };

  const actions: OracleActions = {
    region,
    latest: latest && 'root' in latest ? latest.root : undefined,
    favorites,
    onFavorite: (id) => setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    onRoll: roll,
    onReference: (id) => setDialog({ reference: id }),
  };

  const clearSearch = () => setQuery('');
  const tab = (href: string, label: string, icon: React.ReactNode, active: boolean) => (
    <a href={href} aria-current={active ? 'page' : undefined} onClick={clearSearch}>{icon}<span>{label}</span></a>
  );
  // Do outro lado, a aba leva à última tela; no próprio lado, ao começo.
  const moduleTab = (id: Module, label: string, icon: React.ReactNode) =>
    tab(inside === id ? startOf(game)[id] : spots[id], label, icon, inside === id);
  const moduleTabs = (
    <>
      {moduleTab('moves', t('nav.moves'), <FaBookOpen aria-hidden />)}
      {moduleTab('oracles', t('nav.oracles'), <D10Icon />)}
    </>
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
        <nav className="modules" aria-label={t('nav.sections')}>{moduleTabs}</nav>
        <button type="button" className="free-roll" aria-label={t('roll.free')} title={t('roll.free')} onClick={() => setFreeRoll(true)}><MoveDice /></button>
        <div className="search">
          <FaSearch aria-hidden />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (view === 'results' && e.target.value) go(inMoves ? { view: 'moves', game } : { view: 'home' });
            }}
            onKeyDown={(e) => e.key === 'Escape' && (clearSearch(), searchRef.current?.blur())}
            placeholder={t(inMoves ? 'moves.search' : 'search.placeholder')}
            aria-label={t(inMoves ? 'moves.search' : 'search.label')}
          />
          {query && <button type="button" className="icon-button" aria-label={t('search.clear')} onClick={clearSearch}><FaTimes aria-hidden /></button>}
        </div>
        {game === 'starforged' && !inMoves && (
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
        <nav className="side" aria-label={t(inMoves ? 'nav.moves' : 'home.tables')} onClick={(e) => (e.target as HTMLElement).closest('a') && clearSearch()}>
          {inMoves ? (
            <Suspense fallback={null}><MovesNav game={game} delve={delveOn} id={movesId} /></Suspense>
          ) : (
            <>
              <TileLinks
                tiles={[
                  { href: '#/', name: t('nav.home'), icon: <D10Icon />, color: HOME_COLOR, current: view === 'home' },
                  { href: '#/favorites', name: t('home.favorites'), icon: <FaStar className="category-icon" aria-hidden />, color: FAVORITES_COLOR, current: view === 'favorites' },
                  ...(showSite ? [{ href: '#/site', name: t('delve.title'), icon: <FaDungeon className="category-icon" aria-hidden />, color: ORACLE_COLOR[game], current: view === 'site' }] : []),
                ]}
              />
              <CollectionLinks game={game} delve={delveOn} current={oracleHere?.id} />
            </>
          )}
        </nav>
        <main id="main" tabIndex={-1}>
          {view === 'moves' ? (
            <Suspense fallback={null}>
              <MovesView game={game} delve={delveOn} id={movesId} query={query} onOpen={clearSearch} roller={{ character, latest: docked && !rolling ? latest : undefined, onRoll: rollMove, onOracle: roll }} />
            </Suspense>
          ) : hits ? (
            <SearchResults query={query} hits={hits} onRoll={roll} onOpen={clearSearch} />
          ) : view === 'oracle' ? (
            <OraclePage key={oracleHere!.id} id={oracleHere!.id} actions={actions} />
          ) : view === 'favorites' ? (
            <FavoritesPage game={game} delve={delveOn} actions={actions} />
          ) : view === 'site' ? (
            <SiteView delve={delve} onReference={actions.onReference} />
          ) : (
            <Home game={game} delve={delveOn} question={question} onQuestion={setQuestion} actions={actions} />
          )}
        </main>
        <div className="aside"><ResultsPanel results={results} character={character} onReference={actions.onReference} /></div>
      </div>

      {effects && impact && <ImpactLayer key={impact.key} impact={impact} />}
      <div id="dice" aria-hidden />
      <p className="rolling" role="status">{rolling && t('results.rolling')}</p>

      <div className="bottom">
        <div aria-live="polite">
          {docked && latest && !rolling && view !== 'results' && (view !== 'site' || 'roll' in latest) && (
            <ResultSheet key={latest.key} entry={latest} results={results} character={character} onReference={actions.onReference} onClose={() => setDocked(false)} />
          )}
        </div>
        <nav className="tabs" aria-label={t('nav.sections')}>
          {moduleTabs}
          {tab(hrefFor({ view: 'results' }), t('nav.results'), <FaListUl aria-hidden />, view === 'results')}
        </nav>
      </div>

      {freeRoll && <Suspense fallback={null}><RollDialog ask={{}} game={game} character={character} onRoll={rollMove} onClose={() => setFreeRoll(false)} /></Suspense>}
      {dialog === 'settings' && (
        <SettingsDialog
          appearance={appearance}
          delve={delveOn}
          dice={dice}
          onDice={setDice}
          diceOnSets={diceOnSets}
          onDiceOnSets={setDiceOnSets}
          diceColor={diceColor}
          game={game}
          onDiceColor={setDiceColor}
          effects={effects}
          onEffects={setEffects}
          sound={sound}
          onSound={(on) => { setSound(on); if (on) playSound('strong_hit', false); }}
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
