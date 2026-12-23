import type { ReactNode } from 'react';
import type { GameMode } from '../engine/types';

// Posições fixas: o céu não muda a cada render.
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: (i * 197.3) % 800, y: (i * i * 7.7 + i * 31) % 300, r: i % 11 === 0 ? 1.6 : i % 3 === 0 ? 1 : 0.6 }));
const EMBERS = Array.from({ length: 26 }, (_, i) => ({ x: 560 + ((i * 47) % 150), y: 90 + ((i * 61) % 170), r: 0.7 + (i % 4) * 0.45 }));

function Space() {
  return (
    <>
      <defs>
        <radialGradient id="nebula" cx="0.78" cy="1.05" r="0.95">
          <stop offset="0" stopColor="#ff8b3d" /><stop offset="0.28" stopColor="#b9321b" /><stop offset="0.62" stopColor="#3b1420" /><stop offset="1" stopColor="#0b0d14" />
        </radialGradient>
        <linearGradient id="planet" x1="0.15" y1="0.9" x2="0.75" y2="0.1">
          <stop offset="0" stopColor="#ffb36b" /><stop offset="0.22" stopColor="#a8452a" /><stop offset="0.55" stopColor="#2b1a24" /><stop offset="1" stopColor="#0c0d14" />
        </linearGradient>
        <linearGradient id="ring" x1="0" x2="1">
          <stop offset="0" stopColor="#ffd3a1" /><stop offset="0.5" stopColor="#d9764a" /><stop offset="1" stopColor="#4d2a30" />
        </linearGradient>
        <clipPath id="ring-front"><rect x="380" y="112" width="420" height="200" transform="rotate(-16 625 112)" /></clipPath>
      </defs>
      <rect width="800" height="300" fill="url(#nebula)" />
      {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff4e6" opacity={0.35 + (i % 5) * 0.12} />)}
      <g transform="rotate(-16 625 112)" fill="none" stroke="url(#ring)">
        <ellipse cx="625" cy="112" rx="158" ry="27" strokeWidth="9" opacity="0.75" />
        <ellipse cx="625" cy="112" rx="136" ry="21" strokeWidth="3" opacity="0.6" />
      </g>
      <circle cx="625" cy="112" r="82" fill="url(#planet)" />
      <g clipPath="url(#ring-front)">
        <g transform="rotate(-16 625 112)" fill="none" stroke="url(#ring)">
          <ellipse cx="625" cy="112" rx="158" ry="27" strokeWidth="9" />
          <ellipse cx="625" cy="112" rx="136" ry="21" strokeWidth="3" />
        </g>
      </g>
    </>
  );
}

function Ironlands() {
  return (
    <>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d282c" /><stop offset="0.6" stopColor="#52656a" /><stop offset="1" stopColor="#7d8f91" />
        </linearGradient>
        <linearGradient id="blade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe8e8" /><stop offset="0.45" stopColor="#b9c6c7" /><stop offset="0.72" stopColor="#ffb347" /><stop offset="1" stopColor="#ff5a1f" />
        </linearGradient>
        <radialGradient id="heat"><stop offset="0" stopColor="#ff8a2e" stopOpacity="0.85" /><stop offset="1" stopColor="#ff5a1f" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="800" height="300" fill="url(#sky)" />
      <path fill="#54676c" d="M0 170 70 118l38 26 62-70 44 48 30-20 74 72 58-44 70 50 66-86 52 54 40-32 84 78 112-60v170H0Z" />
      <path fill="#33434a" d="M0 214 60 186l64 22 70-52 42 34 72-20 84 48 76-30 88 34 74-46 70 40 100-34v118H0Z" />
      <path fill="#121a1d" d="M0 262 90 244l110 14 120-16 130 16 110-10 90 8 150-14v58H0Z" />
      <ellipse cx="634" cy="256" rx="150" ry="58" fill="url(#heat)" />
      <path d="M634 256c-40 10-92 2-120 16s-70 6-110 28" fill="none" stroke="#ff7a2a" strokeWidth="5" strokeLinecap="round" />
      <path d="M634 256c-40 10-92 2-120 16s-70 6-110 28" fill="none" stroke="#ffe0a0" strokeWidth="1.6" strokeLinecap="round" />
      <path fill="url(#blade)" d="M626 92h16l-3 164h-10Z" />
      <path fill="#7f8f90" d="M633 92h2v150h-2Z" />
      <path fill="#1a2224" stroke="#93a2a3" strokeWidth="1.5" d="M596 84h76l5 9h-86Z" />
      <path fill="#2b2320" d="M629 42h10v42h-10Z" />
      <circle cx="634" cy="36" r="8" fill="#1a2224" stroke="#93a2a3" strokeWidth="1.5" />
      {EMBERS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffb05a" opacity={0.4 + (i % 4) * 0.18} />)}
    </>
  );
}

/** Boca de um sítio: arco de pedra, degraus descendo e luz no fundo. A rocha passa da moldura para o arco caber inteiro em qualquer largura. */
function Depths() {
  return (
    <>
      <defs>
        <linearGradient id="rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a2327" /><stop offset="1" stopColor="#33424a" /></linearGradient>
        <radialGradient id="deep" cx="0.5" cy="0.72" r="0.7"><stop offset="0" stopColor="#ffd9a0" /><stop offset="0.25" stopColor="#f08a35" /><stop offset="0.6" stopColor="#6b2a12" /><stop offset="1" stopColor="#150d0a" /></radialGradient>
        <radialGradient id="spill"><stop offset="0" stopColor="#ff9a45" stopOpacity="0.55" /><stop offset="1" stopColor="#ff7a2a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-2400" y="-600" width="3200" height="900" fill="url(#rock)" />
      <g id="cave">
      <path fill="#253137" d="M0 0h800v52l-62 26-54-34-70 30-58-26-84 40-70-36-92 32-78-42-94 30-60-22L0 88Z" />
      <path fill="#141c1f" d="M0 0h800v26l-48 40-22-34-40 28-34-30-52 22-46-24-70 36-52-30-80 26-66-34-90 30-74-26-52 22L0 40Z" />
      <path fill="#10171a" d="M0 300v-34l80-14 96 12 90-16 110 20 90-10 50 16v26Z" />
      </g>
      <use href="#cave" transform="scale(-1 1)" />
      <use href="#cave" x="-1600" />
      <path fill="#2c3a41" d="M420 300V150l38-54 60-44 62-22h100l66 26 54 50v194Z" />
      <path fill="#46565d" d="M516 300V146c0-62 50-104 114-104s114 42 114 104v154h-24V148c0-48-40-82-90-82s-90 34-90 82v152Z" />
      <g stroke="#1a2327" strokeWidth="3"><path d="M516 190h24M516 236h24M720 190h24M720 236h24M524 112l24 10M560 66l16 22M612 43l4 24M648 43l-4 24M700 66l-16 22M736 112l-24 10" /></g>
      <path fill="url(#deep)" d="M540 300V148c0-48 40-82 90-82s90 34 90 82v152Z" />
      <g fill="#120b08"><path d="M540 300v-26h180v26Z" /><path opacity=".8" d="M552 274v-20h156v20Z" /><path opacity=".6" d="M564 254v-16h132v16Z" /><path opacity=".42" d="M575 238v-13h110v13Z" /><path opacity=".28" d="M584 225v-10h92v10Z" /></g>
      <g stroke="#ffb870" strokeWidth="1.6" opacity=".8"><path d="M541 274h178M553 254h154M565 238h130M576 225h108" /></g>
      <ellipse cx="630" cy="290" rx="190" ry="60" fill="url(#spill)" />
      <path fill="#10171a" d="M800 300v-40l-40 8-30 32Z" />
      {EMBERS.map((s, i) => <circle key={i} cx={s.x - 4} cy={s.y + 10} r={s.r} fill="#ffc27a" opacity={0.35 + (i % 4) * 0.18} />)}
    </>
  );
}

/** Faixa ilustrada: planeta em brasa (Starforged) ou lâmina fincada nas Terras de Ferro. */
export function Scene({ game, children, className = '' }: { game: GameMode | 'site'; children: ReactNode; className?: string }) {
  return (
    <div className={`scene ${className}`}>
      <svg viewBox={game === 'site' ? '430 0 370 300' : '0 0 800 300'} preserveAspectRatio={game === 'site' ? 'xMaxYMax meet' : className === 'scene-page' ? 'xMaxYMin slice' : 'xMaxYMid slice'} aria-hidden focusable="false">
        {game === 'site' ? <Depths /> : game === 'starforged' ? <Space /> : <Ironlands />}
      </svg>
      {children}
    </div>
  );
}
