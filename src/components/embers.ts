import type { ActionOutcome } from '../engine/action';

interface Bit { x: number; y: number; vx: number; vy: number; size: number; born: number; life: number; phase: number; spin: number; ash: boolean; shade: number }

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Mancha de luz pronta: desenhar imagem é bem mais leve que criar um degradê por brasa. */
function glowSprite(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, inner);
  fill.addColorStop(0.25, outer);
  fill.addColorStop(1, 'rgba(255, 80, 0, 0)');
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function ember(w: number, h: number, power: number): Bit {
  return { x: between(-0.05, 1.05) * w, y: h + between(0, 30), vx: between(-20, 20), vy: -between(0.35, 1.15) * h * power, size: between(0.8, 2.6), born: between(0, 0.45), life: between(0.7, 1.5), phase: between(0, 6.3), spin: between(2, 5), ash: false, shade: Math.random() };
}

function burst(x: number, y: number, reach: number, born: number): Bit {
  const a = between(0, Math.PI * 2);
  const v = between(0.2, 1) * reach;
  return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: between(0.8, 2.8), born, life: between(0.5, 1.4), phase: between(0, 6.3), spin: between(2, 5), ash: false, shade: Math.random() };
}

function flake(w: number, h: number): Bit {
  return { x: between(0, 1) * w, y: between(-0.25, 0.75) * h, vx: between(-14, 14), vy: between(50, 150), size: between(1.5, 5), born: between(0, 0.35), life: between(1.1, 1.9), phase: between(0, 6.3), spin: between(1, 3.5), ash: true, shade: Math.random() };
}

/** Brasas que sobem (sucesso), cinza que cai (falha) ou poucas brasas que sobem e tornam a cair (parcial). Devolve como parar. */
export function playEmbers(canvas: HTMLCanvasElement, outcome: ActionOutcome, match: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const many = Math.min(1.6, Math.max(0.7, w / 800));
  const make = (n: number, fn: () => Bit) => Array.from({ length: Math.round(n * many) }, fn);
  const bits = outcome === 'miss' ? make(80, () => flake(w, h))
    : outcome === 'weak_hit' ? make(55, () => ember(w, h, 0.75))
      : make(210, () => ember(w, h, 1.7));
  if (match) bits.push(...make(90, () => burst(w / 2, h * 0.4, Math.max(w, h) * 0.55, 0.3)));

  const hot = glowSprite('rgba(255, 244, 205, 1)', 'rgba(255, 158, 48, 0.55)');
  const dying = glowSprite('rgba(255, 170, 110, 1)', 'rgba(205, 45, 15, 0.5)');
  const start = performance.now();
  let before = start;
  let frame = 0;

  const draw = (now: number) => {
    const t = (now - start) / 1000;
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const b of bits) {
      const age = (t - b.born) / b.life;
      if (age >= 1) continue;
      alive = true;
      if (age < 0) continue;
      const sway = Math.sin(t * b.spin + b.phase);
      b.x += (b.vx + sway * (b.ash ? 26 : 38)) * dt;
      b.y += b.vy * dt;
      if (!b.ash) {
        b.vx *= 1 - 1.3 * dt;
        b.vy *= 1 - 1.3 * dt;
        if (outcome === 'weak_hit') b.vy += h * 0.75 * dt;
      }
      const fade = Math.min(1, age * 8) * (1 - age) ** 0.8;
      if (b.ash) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.phase + t * b.spin * 0.5);
        // O floco vira no ar: a largura oscila.
        ctx.scale(0.35 + 0.65 * Math.abs(sway), 1);
        ctx.globalAlpha = fade * 0.85;
        const g = 95 + b.shade * 95;
        ctx.fillStyle = `rgb(${g + 6}, ${g}, ${g - 4})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.size, b.size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (b.shade > 0.72) {
          ctx.globalAlpha = fade * (1 - age);
          ctx.drawImage(dying, b.x - b.size * 2.5, b.y - b.size * 2.5, b.size * 5, b.size * 5);
        }
      } else {
        // Brasa rápida deixa rastro na direção em que voa.
        const speed = Math.hypot(b.vx, b.vy);
        const r = b.size * 4.5 * (1 - age * 0.5);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx + sway * 38));
        ctx.scale(1 + Math.min(2.6, speed / 260), 1);
        ctx.globalAlpha = fade * (0.75 + 0.25 * Math.sin(t * 17 + b.phase));
        ctx.drawImage(outcome === 'miss' || (age > 0.6 && b.shade > 0.4) ? dying : hot, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
    }
    if (alive) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, w, h);
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
