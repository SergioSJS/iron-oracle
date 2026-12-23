import type { ReactNode } from 'react';

// Ícones de categoria do Pocket Moves, pelo nome da categoria sem "-moves".
const dot = (cx: number, cy: number, r = 1) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;

const SHAPES: Record<string, ReactNode> = {
  session: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  adventure: <path d="M3 18 9 8l4 6 3-5 5 9z" />,
  quest: <><path d="M6 21V3" /><path d="M6 4h12l-4 4 4 4H6" /></>,
  connection: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></>,
  exploration: <><circle cx="12" cy="12" r="9" /><path d="M15 9l-4 2-2 4 4-2z" fill="currentColor" stroke="none" /></>,
  combat: <><path d="M5 19 17 7" /><path d="M14 4l6 6" /><path d="M3 21l4-4" /></>,
  suffer: <path d="M12 3 9 10l5 2-6 9" />,
  recover: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  threshold: <path d="M6 21V9a6 6 0 0 1 12 0v12" />,
  legacy: <path d="M6 3h12L12 12 18 21H6l6-9z" />,
  fate: <><rect x="4" y="4" width="16" height="16" rx="3" />{dot(9, 9)}{dot(12, 12)}{dot(15, 15)}</>,
  journey: <path d="M8 21c0-6 8-6 8-12 0-3-2-5-4-6" />,
  'scene-challenge': <><rect x="2" y="10" width="4" height="6" /><rect x="7.3" y="10" width="4" height="6" /><rect x="12.7" y="10" width="4" height="6" /><rect x="18" y="10" width="4" height="6" /></>,
  relationship: <path d="M12 20C5 14 3 10 5 7c2-2 5-1 7 2 2-3 5-4 7-2 2 3 0 7-7 13z" />,
  delve: <><path d="M6 8l6 6 6-6" /><path d="M6 14l6 6 6-6" /></>,
  failure: <><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  threat: <><path d="M12 3 22 20H2z" /><path d="M12 10v4" />{dot(12, 17, 0.6)}</>,
  rarity: <><path d="M4 9h16L12 21z" /><path d="M4 9 8 3h8l4 6" /></>,
};

export function CategoryIcon({ id }: { id: string }) {
  return (
    <svg className="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {SHAPES[id.replace(/-moves$/, '')]}
    </svg>
  );
}
