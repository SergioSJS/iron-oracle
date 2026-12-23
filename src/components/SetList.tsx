import { recipes } from '../engine/recipes';
import { nameOf } from '../engine/text';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { OracleIcon } from './icons';

/** Conjuntos de tabelas que rolam de uma vez, em um toque. */
export function SetList({ game, delve = false, onRoll }: { game: GameMode; delve?: boolean; onRoll: (id: string) => void }) {
  const { lang } = useI18n();
  return (
    <ul className="sets">
      {recipes.filter((r) => r.game === game && !!r.delve === delve).map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onRoll(`recipe:${r.id}`)}>
            <span className="badge"><OracleIcon id={`recipe:${r.id}`} /></span> <span>{nameOf(`recipe:${r.id}`, lang)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
