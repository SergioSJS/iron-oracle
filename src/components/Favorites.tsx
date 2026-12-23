import { FaArrowLeft, FaRegStar } from 'react-icons/fa';
import { nodes } from '../engine/data';
import { fullNameOf } from '../engine/text';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { TableItem } from './OraclePage';
import type { OracleActions } from './OraclePage';

/** Sem nenhum favorito, ensina a marcar em vez de sumir. */
export function Favorites({ game, delve, actions }: { game: GameMode; delve: boolean; actions: OracleActions }) {
  const { lang, t } = useI18n();
  const ids = actions.favorites.filter((id) => {
    const n = nodes.get(id);
    return n?.kind === 'table' && n.game === game && (delve || !n.delve);
  });
  if (ids.length === 0) return <p className="empty favorites-empty"><FaRegStar aria-hidden /> <span>{t('favorites.oracles')}</span></p>;
  return (
    <ul className="table-list">
      {ids.map((id) => <TableItem key={id} id={id} title={fullNameOf(id, lang)} actions={actions} />)}
    </ul>
  );
}

export function FavoritesPage(props: { game: GameMode; delve: boolean; actions: OracleActions }) {
  const { t } = useI18n();
  return (
    <section className="page" aria-labelledby="page-title">
      <a className="back" href={hrefFor({ view: 'home' })}><FaArrowLeft aria-hidden /> {t('nav.oracles')}</a>
      <h1 id="page-title" className="page-title" tabIndex={-1}>{t('home.favorites')}</h1>
      <Favorites {...props} />
    </section>
  );
}
