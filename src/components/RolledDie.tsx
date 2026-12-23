const INK = '#1a1206';
/** Facetas do ícone do app: ponta esquerda e direita, base esquerda e direita, frente. */
const FACETS = ['50,14 13,54 27,57', '50,14 73,57 87,54', '13,54 27,57 50,69 50,88', '87,54 73,57 50,69 50,88', '50,14 27,57 50,69 73,57'];
const GOLD = ['#e3a348', '#c98832', '#a8691f', '#824c14', '#ffd48a'];
const ORANGE = ['#d9622b', '#bb4d1c', '#963a12', '#6f280a', '#ff9a5c'];

function Facets({ fills }: { fills: string[] }) {
  return <g stroke={INK} strokeWidth="3" strokeLinejoin="round">{FACETS.map((points, i) => <polygon key={points} points={points} fill={fills[i]} />)}</g>;
}

const Digit = ({ value }: { value: number }) => <text x="50" y="58" textAnchor="middle" fontSize={value > 9 ? 23 : 29} fill={INK}>{value}</text>;

/** O d10 do ícone com o número que saiu: dourado se foi vencido, laranja se resistiu. */
export function ChallengeDie({ value, beaten, tilt }: { value: number; beaten: boolean; tilt: number }) {
  return (
    <svg className={`rolled-die ${beaten ? 'beaten' : 'unbeaten'}`} viewBox="8 9 84 84" aria-hidden>
      <g transform={`rotate(${tilt} 50 51)`}><Facets fills={beaten ? GOLD : ORANGE} /><Digit value={value} /></g>
    </svg>
  );
}

/** O d100 como na mesa: dourado na dezena, laranja na unidade, arrumados como no ícone. 100 é 0 e 0. */
export function PercentDice({ value }: { value: number }) {
  return (
    <svg className="percent-dice" viewBox="0 0 140 108" aria-hidden>
      <g transform="translate(95 42) rotate(10) scale(.92) translate(-50 -51)"><Facets fills={ORANGE} /><Digit value={value % 10} /></g>
      <g transform="translate(43 62) rotate(-8) translate(-50 -51)"><Facets fills={GOLD} /><Digit value={Math.floor(value / 10) % 10} /></g>
    </svg>
  );
}

const Cube = () => (
  <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
    <polygon points="16,27 28,15 86,15 74,27" fill="#fffaf0" />
    <polygon points="74,27 86,15 86,73 74,85" fill="#b3a68c" />
    <polygon points="16,27 74,27 74,85 16,85" fill="#ece2cc" />
  </g>
);
const PIPS = [[29, 40], [61, 40], [45, 56], [29, 72], [61, 72]];

/** O que todo movimento joga: 1d6 e 2d10. */
export function MoveDice() {
  return (
    <span className="move-dice" aria-hidden>
      <svg viewBox="8 9 84 84"><Cube />{PIPS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5.5" fill={INK} />)}</svg>
      <svg viewBox="8 9 84 84"><g transform="rotate(-8 50 51)"><Facets fills={GOLD} /></g></svg>
      <svg viewBox="8 9 84 84"><g transform="rotate(10 50 51)"><Facets fills={ORANGE} /></g></svg>
    </span>
  );
}

/** O d6 no mesmo traço, em osso para não se confundir com os de desafio. */
export function ActionDie({ value, cancelled }: { value: number; cancelled: boolean }) {
  return (
    <svg className={cancelled ? 'rolled-die cancelled' : 'rolled-die'} viewBox="8 9 84 84" aria-hidden>
      <Cube />
      <text x="45" y="69" textAnchor="middle" fontSize="38" fill={INK}>{value}</text>
      {cancelled && <path d="M20 81 70 31" stroke="#b3261e" strokeWidth="7" strokeLinecap="round" />}
    </svg>
  );
}
