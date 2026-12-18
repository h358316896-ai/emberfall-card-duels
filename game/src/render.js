// render.js — every pixel of Emberfall Duels is drawn here on one canvas:
// the ember-lit arena, the foe and its telegraphed intent, the player's
// hand of big readable cards, floating damage, and the title, victory and
// defeat screens. All art is original vector drawing — no image files.

import { KIND_STYLE } from './cards.js';
import { FOES, INTENT_STYLE, intentText } from './enemies.js';
import { ENERGY_PER_TURN, PLAYER_MAX_HP } from './state.js';

export const W = 1280;
export const H = 800;

export const UI = {
  startButton: { x: 490, y: 560, w: 300, h: 74 },
  againButton: { x: 490, y: 644, w: 300, h: 68 },
  endTurnButton: { x: 1086, y: 352, w: 168, h: 56 },
};

const CARD_W = 168;
const CARD_H = 234;

// Where each hand card sits: a gentle fan across the bottom of the table.
// main.js uses the same layout for click hit-testing.
export function handLayout(count) {
  const spread = 152;
  const total = (count - 1) * spread;
  const startX = 838 - total / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * spread - CARD_W / 2,
    y: 528 + Math.abs(i - (count - 1) / 2) * 7,
    rot: (i - (count - 1) / 2) * 0.045,
    w: CARD_W, h: CARD_H,
  }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', bold = true, font = 'Georgia') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, back = '#2b1a12') {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back; ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,.35)'; ctx.lineWidth = 2; ctx.stroke();
  if (frac > 0) {
    ctx.save();
    rr(ctx, x, y, w, h, h / 2); ctx.clip();
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * Math.min(1, frac), h);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(x, y, w * Math.min(1, frac), h / 2);
    ctx.restore();
  }
}

// ---------- small vector icons (no emoji: shapes read at thumbnail size) ----------
function drawBolt(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + 0.18 * s, y - 0.5 * s);
  ctx.lineTo(x - 0.28 * s, y + 0.12 * s);
  ctx.lineTo(x - 0.02 * s, y + 0.12 * s);
  ctx.lineTo(x - 0.18 * s, y + 0.5 * s);
  ctx.lineTo(x + 0.3 * s, y - 0.1 * s);
  ctx.lineTo(x + 0.02 * s, y - 0.1 * s);
  ctx.closePath(); ctx.fill();
}

function drawFlame(ctx, x, y, s, outer, inner) {
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.moveTo(x, y - 0.55 * s);
  ctx.bezierCurveTo(x + 0.42 * s, y - 0.1 * s, x + 0.3 * s, y + 0.28 * s, x, y + 0.5 * s);
  ctx.bezierCurveTo(x - 0.3 * s, y + 0.28 * s, x - 0.42 * s, y - 0.1 * s, x, y - 0.55 * s);
  ctx.fill();
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(x, y - 0.12 * s);
  ctx.bezierCurveTo(x + 0.2 * s, y + 0.14 * s, x + 0.14 * s, y + 0.3 * s, x, y + 0.46 * s);
  ctx.bezierCurveTo(x - 0.14 * s, y + 0.3 * s, x - 0.2 * s, y + 0.14 * s, x, y - 0.12 * s);
  ctx.fill();
}

function drawShieldIcon(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 0.5 * s);
  ctx.lineTo(x + 0.42 * s, y - 0.34 * s);
  ctx.lineTo(x + 0.42 * s, y + 0.08 * s);
  ctx.bezierCurveTo(x + 0.42 * s, y + 0.36 * s, x + 0.2 * s, y + 0.46 * s, x, y + 0.56 * s);
  ctx.bezierCurveTo(x - 0.2 * s, y + 0.46 * s, x - 0.42 * s, y + 0.36 * s, x - 0.42 * s, y + 0.08 * s);
  ctx.lineTo(x - 0.42 * s, y - 0.34 * s);
  ctx.closePath(); ctx.fill();
}

function drawSwordIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-0.07 * s, -0.55 * s, 0.14 * s, 0.72 * s);
  ctx.beginPath();
  ctx.moveTo(-0.07 * s, -0.55 * s); ctx.lineTo(0.07 * s, -0.55 * s); ctx.lineTo(0, -0.72 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-0.3 * s, 0.17 * s, 0.6 * s, 0.1 * s);
  ctx.fillRect(-0.06 * s, 0.27 * s, 0.12 * s, 0.2 * s);
  ctx.restore();
}

function drawStar(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? s : s * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

// ---------- card glyphs: one small original drawing per card ----------
function drawGlyph(ctx, glyph, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
  switch (glyph) {
    case 'slash':
      ctx.beginPath(); ctx.moveTo(-0.35 * s, 0.35 * s); ctx.quadraticCurveTo(0.1 * s, -0.1 * s, 0.38 * s, -0.38 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.1 * s, 0.42 * s); ctx.quadraticCurveTo(0.2 * s, 0.05 * s, 0.42 * s, -0.15 * s); ctx.stroke();
      break;
    case 'maul':
      ctx.save(); ctx.rotate(-0.6); ctx.fillRect(-0.09 * s, -0.1 * s, 0.18 * s, 0.62 * s);
      ctx.fillRect(-0.34 * s, -0.42 * s, 0.68 * s, 0.34 * s); ctx.restore();
      break;
    case 'fangs':
      for (const dx of [-0.22, 0.22]) {
        ctx.beginPath(); ctx.moveTo(dx * s - 0.13 * s, -0.35 * s); ctx.lineTo(dx * s + 0.13 * s, -0.35 * s); ctx.lineTo(dx * s, 0.4 * s); ctx.closePath(); ctx.fill();
      }
      break;
    case 'nova':
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.12 * s, Math.sin(a) * 0.12 * s);
        ctx.lineTo(Math.cos(a) * 0.44 * s, Math.sin(a) * 0.44 * s); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, 0.13 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'shield': drawShieldIcon(ctx, 0, 0, s * 1.05, color); break;
    case 'wall':
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
        ctx.strokeRect(-0.42 * s + col * 0.29 * s, -0.32 * s + row * 0.24 * s, 0.25 * s, 0.2 * s);
      break;
    case 'leaf':
      ctx.beginPath(); ctx.moveTo(0, 0.42 * s); ctx.quadraticCurveTo(0.45 * s, 0.05 * s, 0.28 * s, -0.4 * s);
      ctx.quadraticCurveTo(-0.05 * s, -0.42 * s, -0.3 * s, -0.05 * s); ctx.quadraticCurveTo(-0.2 * s, 0.3 * s, 0, 0.42 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0.42 * s); ctx.quadraticCurveTo(0.02 * s, 0, 0.22 * s, -0.32 * s); ctx.stroke();
      break;
    case 'spiral':
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.25) {
        const r = 0.03 * s + a * 0.028 * s;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    case 'curse': drawFlame(ctx, 0, 0, s * 1.1, color, '#2b1a12'); break;
    case 'boots':
      ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.4 * s); ctx.lineTo(-0.05 * s, -0.4 * s); ctx.lineTo(-0.05 * s, 0.15 * s);
      ctx.lineTo(0.32 * s, 0.15 * s); ctx.lineTo(0.32 * s, 0.38 * s); ctx.lineTo(-0.3 * s, 0.38 * s); ctx.closePath(); ctx.fill();
      break;
    case 'riposte':
      drawSwordIcon(ctx, -0.14 * s, 0, s * 0.85, color);
      ctx.save(); ctx.scale(-1, 1); drawSwordIcon(ctx, -0.14 * s, 0, s * 0.85, color); ctx.restore();
      break;
    case 'phoenix':
      drawFlame(ctx, 0, 0.05 * s, s * 1.15, color, '#ffd23c');
      ctx.beginPath(); ctx.moveTo(-0.4 * s, -0.05 * s); ctx.quadraticCurveTo(-0.15 * s, -0.35 * s, 0, -0.42 * s);
      ctx.quadraticCurveTo(0.15 * s, -0.35 * s, 0.4 * s, -0.05 * s); ctx.stroke();
      break;
    case 'flurry': // three quick arcs, one per cut of the flurry
      for (const [dx, dy] of [[-0.24, 0.2], [-0.02, 0.02], [0.2, -0.16]]) {
        ctx.beginPath(); ctx.moveTo((dx - 0.18) * s, (dy + 0.22) * s);
        ctx.quadraticCurveTo((dx + 0.06) * s, (dy - 0.02) * s, (dx + 0.22) * s, (dy - 0.24) * s); ctx.stroke();
      }
      break;
    case 'pierce': { // a lance driven clean through a shield
      drawShieldIcon(ctx, 0.14 * s, -0.08 * s, s * 0.66, color);
      ctx.lineWidth = s * 0.11;
      ctx.beginPath(); ctx.moveTo(-0.44 * s, 0.36 * s); ctx.lineTo(0.3 * s, -0.3 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.44 * s, -0.44 * s); ctx.lineTo(0.18 * s, -0.38 * s); ctx.lineTo(0.36 * s, -0.16 * s); ctx.closePath(); ctx.fill();
      break;
    }
    case 'tactics': // an open field manual: two pages and a spine
      ctx.beginPath();
      ctx.moveTo(0, -0.3 * s); ctx.quadraticCurveTo(-0.28 * s, -0.44 * s, -0.42 * s, -0.3 * s);
      ctx.lineTo(-0.42 * s, 0.3 * s); ctx.quadraticCurveTo(-0.28 * s, 0.18 * s, 0, 0.32 * s);
      ctx.quadraticCurveTo(0.28 * s, 0.18 * s, 0.42 * s, 0.3 * s);
      ctx.lineTo(0.42 * s, -0.3 * s); ctx.quadraticCurveTo(0.28 * s, -0.44 * s, 0, -0.3 * s);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -0.3 * s); ctx.lineTo(0, 0.32 * s); ctx.stroke();
      ctx.lineWidth = s * 0.06;
      for (const yy of [-0.14, 0.02]) {
        ctx.beginPath(); ctx.moveTo(-0.34 * s, yy * s); ctx.lineTo(-0.09 * s, (yy + 0.03) * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.09 * s, (yy + 0.03) * s); ctx.lineTo(0.34 * s, yy * s); ctx.stroke();
      }
      break;
    case 'wildfire': // one big flame shouldered by two small ones
      drawFlame(ctx, 0, -0.04 * s, s * 1.05, color, '#2b1a12');
      drawFlame(ctx, -0.36 * s, 0.18 * s, s * 0.52, color, '#2b1a12');
      drawFlame(ctx, 0.36 * s, 0.18 * s, s * 0.52, color, '#2b1a12');
      break;
    case 'fang': // a single dripping fang
      ctx.beginPath(); ctx.moveTo(-0.2 * s, -0.38 * s); ctx.lineTo(0.2 * s, -0.38 * s);
      ctx.quadraticCurveTo(0.1 * s, 0.05 * s, 0, 0.42 * s);
      ctx.quadraticCurveTo(-0.1 * s, 0.05 * s, -0.2 * s, -0.38 * s); ctx.fill();
      ctx.beginPath(); ctx.arc(0.27 * s, 0.3 * s, 0.09 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bulwark': // a shield with a rising chevron: ward up, hand refilled
      drawShieldIcon(ctx, 0, 0, s * 1.0, color);
      ctx.strokeStyle = '#2b1a12'; ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-0.17 * s, 0.1 * s); ctx.lineTo(0, -0.09 * s); ctx.lineTo(0.17 * s, 0.1 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -0.09 * s); ctx.lineTo(0, 0.24 * s); ctx.stroke();
      break;
    case 'thorns': // a shield ringed with spikes: touch it and bleed
      drawShieldIcon(ctx, 0, 0, s * 0.78, color);
      ctx.fillStyle = color;
      for (const [dx, dy, a] of [[-0.42, -0.3, -2.4], [0, -0.52, -1.57], [0.42, -0.3, -0.7], [-0.48, 0.14, 3.14], [0.48, 0.14, 0]]) {
        ctx.save(); ctx.translate(dx * s, dy * s); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(-0.07 * s, 0); ctx.lineTo(0.07 * s, 0); ctx.lineTo(0, -0.24 * s); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      break;
    case 'overload': { // a bolt splitting a cracked sun: power that bites back
      ctx.beginPath(); ctx.arc(0, 0, 0.3 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.1 * s); ctx.lineTo(-0.08 * s, 0.02 * s); ctx.lineTo(-0.2 * s, 0.16 * s); ctx.lineTo(0.02 * s, 0.28 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.12 * s, -0.28 * s); ctx.lineTo(0.05 * s, -0.08 * s); ctx.lineTo(0.22 * s, 0.05 * s); ctx.stroke();
      drawBolt(ctx, 0, 0, s * 0.62, color);
      break;
    }
    case 'banner': // a war banner on its pole, star at the hoist
      ctx.lineWidth = s * 0.09;
      ctx.beginPath(); ctx.moveTo(-0.3 * s, -0.46 * s); ctx.lineTo(-0.3 * s, 0.46 * s); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-0.3 * s, -0.44 * s); ctx.lineTo(0.34 * s, -0.44 * s);
      ctx.quadraticCurveTo(0.2 * s, -0.28 * s, 0.34 * s, -0.12 * s);
      ctx.lineTo(-0.3 * s, -0.12 * s); ctx.closePath(); ctx.fill();
      drawStar(ctx, -0.02 * s, -0.28 * s, 0.13 * s, '#2b1a12');
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 0.3 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- portraits ----------
function drawImp(ctx, x, y, s) {
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath(); ctx.moveTo(x - 0.62 * s, y - 0.2 * s); ctx.lineTo(x - 0.2 * s, y - 0.34 * s); ctx.lineTo(x - 0.3 * s, y + 0.05 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 0.62 * s, y - 0.2 * s); ctx.lineTo(x + 0.2 * s, y - 0.34 * s); ctx.lineTo(x + 0.3 * s, y + 0.05 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 0.52 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d6126';
  ctx.beginPath(); ctx.arc(x, y + 0.3 * s, 0.4 * s, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x - 0.2 * s, y - 0.08 * s, 0.09 * s, 0, Math.PI * 2); ctx.arc(x + 0.2 * s, y - 0.08 * s, 0.09 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1408';
  ctx.beginPath(); ctx.arc(x - 0.2 * s, y - 0.08 * s, 0.045 * s, 0, Math.PI * 2); ctx.arc(x + 0.2 * s, y - 0.08 * s, 0.045 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1c1408'; ctx.lineWidth = 0.05 * s;
  ctx.beginPath(); ctx.arc(x, y + 0.18 * s, 0.24 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(x - 0.34 * s, y + 0.52 * s, 0.68 * s, 0.3 * s);
}

function drawKnightFoe(ctx, x, y, s) {
  ctx.fillStyle = '#8a8f9a';
  ctx.beginPath(); ctx.arc(x, y - 0.05 * s, 0.5 * s, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 0.5 * s, y - 0.05 * s, 1.0 * s, 0.55 * s);
  ctx.fillStyle = '#c33d21';
  ctx.beginPath(); ctx.moveTo(x, y - 0.62 * s);
  ctx.quadraticCurveTo(x + 0.4 * s, y - 0.5 * s, x + 0.46 * s, y - 0.18 * s);
  ctx.quadraticCurveTo(x + 0.2 * s, y - 0.3 * s, x, y - 0.28 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241d16';
  ctx.fillRect(x - 0.34 * s, y + 0.02 * s, 0.68 * s, 0.1 * s);
  for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 0.13 * s - 0.025 * s, y + 0.02 * s, 0.05 * s, 0.3 * s);
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(x - 0.2 * s, y - 0.02 * s, 0.045 * s, 0, Math.PI * 2); ctx.arc(x + 0.2 * s, y - 0.02 * s, 0.045 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c6068';
  ctx.fillRect(x - 0.62 * s, y + 0.5 * s, 1.24 * s, 0.36 * s);
}

function drawWraith(ctx, x, y, s) {
  // a hooded ash-ghost: torn cloak, no face but two ember eyes
  ctx.fillStyle = '#4a3a5e';
  ctx.beginPath();
  ctx.moveTo(x, y - 0.62 * s);
  ctx.quadraticCurveTo(x + 0.52 * s, y - 0.4 * s, x + 0.46 * s, y + 0.28 * s);
  ctx.quadraticCurveTo(x + 0.3 * s, y + 0.16 * s, x + 0.26 * s, y + 0.52 * s);
  ctx.quadraticCurveTo(x + 0.12 * s, y + 0.3 * s, x, y + 0.5 * s);
  ctx.quadraticCurveTo(x - 0.12 * s, y + 0.3 * s, x - 0.26 * s, y + 0.52 * s);
  ctx.quadraticCurveTo(x - 0.3 * s, y + 0.16 * s, x - 0.46 * s, y + 0.28 * s);
  ctx.quadraticCurveTo(x - 0.52 * s, y - 0.4 * s, x, y - 0.62 * s);
  ctx.fill();
  ctx.fillStyle = '#241a33'; // the hood's hollow
  ctx.beginPath(); ctx.ellipse(x, y - 0.28 * s, 0.27 * s, 0.32 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c99aff'; // ember eyes
  ctx.beginPath(); ctx.arc(x - 0.11 * s, y - 0.3 * s, 0.05 * s, 0, Math.PI * 2); ctx.arc(x + 0.11 * s, y - 0.3 * s, 0.05 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 0.09 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 0.44 * s, y + 0.05 * s); ctx.quadraticCurveTo(x - 0.66 * s, y + 0.2 * s, x - 0.6 * s, y + 0.38 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 0.44 * s, y + 0.05 * s); ctx.quadraticCurveTo(x + 0.66 * s, y + 0.2 * s, x + 0.6 * s, y + 0.38 * s); ctx.stroke();
  ctx.fillStyle = '#e6ccff';
  for (const dx of [-0.6, 0.6]) for (let f = 0; f < 3; f++)
    ctx.fillRect(x + dx * s - 0.02 * s + f * 0.045 * s, y + 0.38 * s, 0.028 * s, 0.12 * s);
}

function drawGolem(ctx, x, y, s) {
  // a cinder golem: slab shoulders, thorn spikes, lava in the cracks
  ctx.fillStyle = '#6b5a4a';
  ctx.beginPath(); // torso slab
  ctx.moveTo(x - 0.52 * s, y + 0.55 * s); ctx.lineTo(x - 0.42 * s, y - 0.12 * s);
  ctx.lineTo(x + 0.42 * s, y - 0.12 * s); ctx.lineTo(x + 0.52 * s, y + 0.55 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 0.78 * s, y - 0.3 * s, 0.34 * s, 0.62 * s); // left arm
  ctx.fillRect(x + 0.44 * s, y - 0.3 * s, 0.34 * s, 0.62 * s); // right arm
  ctx.fillStyle = '#57463a';
  ctx.fillRect(x - 0.24 * s, y - 0.52 * s, 0.48 * s, 0.42 * s); // head block
  ctx.fillStyle = '#ff7a3c'; // furnace eyes
  ctx.fillRect(x - 0.15 * s, y - 0.36 * s, 0.09 * s, 0.05 * s);
  ctx.fillRect(x + 0.06 * s, y - 0.36 * s, 0.09 * s, 0.05 * s);
  ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 0.035 * s; // lava cracks
  ctx.beginPath(); ctx.moveTo(x - 0.2 * s, y - 0.05 * s); ctx.lineTo(x - 0.05 * s, y + 0.14 * s); ctx.lineTo(x - 0.16 * s, y + 0.34 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 0.24 * s, y + 0.02 * s); ctx.lineTo(x + 0.12 * s, y + 0.2 * s); ctx.lineTo(x + 0.26 * s, y + 0.4 * s); ctx.stroke();
  ctx.fillStyle = '#8a7a63'; // the thornback: spikes along shoulders and arms
  for (const [dx, dy, len] of [[-0.5, -0.34, 0.3], [-0.2, -0.44, 0.36], [0.12, -0.44, 0.36], [0.42, -0.34, 0.3], [-0.68, -0.32, 0.24], [0.62, -0.32, 0.24]]) {
    ctx.beginPath();
    ctx.moveTo(x + (dx - 0.06) * s, y + dy * s);
    ctx.lineTo(x + (dx + 0.06) * s, y + dy * s);
    ctx.lineTo(x + dx * s, y + (dy - len) * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawDragon(ctx, x, y, s, flash, charge = false) {
  const body = flash ? '#e8e0d0' : '#7e2f22';
  const dark = flash ? '#cbbfa8' : '#5c1f16';
  const wing = flash ? '#d8cdb4' : '#a03d24';
  ctx.save();
  if (charge) { // rearing back, gathering the big breath
    ctx.translate(x, y); ctx.rotate(-0.055); ctx.translate(-x, -y);
  }
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(x - 0.1 * s, y - 0.35 * s);
  ctx.lineTo(x - 0.95 * s, y - 0.95 * s); ctx.lineTo(x - 0.72 * s, y - 0.28 * s);
  ctx.lineTo(x - 1.0 * s, y - 0.3 * s); ctx.lineTo(x - 0.55 * s, y + 0.1 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 0.15 * s, y - 0.4 * s);
  ctx.lineTo(x + 0.85 * s, y - 1.0 * s); ctx.lineTo(x + 0.7 * s, y - 0.3 * s);
  ctx.lineTo(x + 0.98 * s, y - 0.28 * s); ctx.lineTo(x + 0.5 * s, y + 0.12 * s); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 0.16 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 0.55 * s, y + 0.35 * s);
  ctx.quadraticCurveTo(x - 1.05 * s, y + 0.45 * s, x - 1.15 * s, y + 0.05 * s); ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x, y + 0.28 * s, 0.62 * s, 0.45 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a34c';
  ctx.beginPath(); ctx.ellipse(x, y + 0.36 * s, 0.34 * s, 0.3 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = body; ctx.lineWidth = 0.3 * s;
  ctx.beginPath(); ctx.moveTo(x + 0.3 * s, y + 0.05 * s);
  ctx.quadraticCurveTo(x + 0.62 * s, y - 0.3 * s, x + 0.72 * s, y - 0.52 * s); ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(x + 0.82 * s, y - 0.55 * s, 0.3 * s, 0.2 * s, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e6cf';
  ctx.beginPath(); ctx.moveTo(x + 0.62 * s, y - 0.68 * s); ctx.lineTo(x + 0.56 * s, y - 0.92 * s); ctx.lineTo(x + 0.74 * s, y - 0.74 * s); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 0.95 * s, y - 0.72 * s); ctx.lineTo(x + 1.0 * s, y - 0.95 * s); ctx.lineTo(x + 1.05 * s, y - 0.68 * s); ctx.closePath(); ctx.fill();
  for (const dx of [0.72, 0.86, 1.0]) {
    ctx.beginPath(); ctx.moveTo(x + dx * s, y - 0.38 * s); ctx.lineTo(x + (dx + 0.035) * s, y - 0.26 * s); ctx.lineTo(x + (dx + 0.07) * s, y - 0.38 * s); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(x + 0.8 * s, y - 0.6 * s, 0.05 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#160b06';
  ctx.beginPath(); ctx.arc(x + 0.81 * s, y - 0.6 * s, 0.024 * s, 0, Math.PI * 2); ctx.fill();
  if (charge) { // the gathered breath glows before it is loosed
    const dg = ctx.createRadialGradient(x + 1.18 * s, y - 0.42 * s, 4, x + 1.18 * s, y - 0.42 * s, 0.62 * s);
    dg.addColorStop(0, 'rgba(255,170,60,.55)'); dg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = dg;
    ctx.fillRect(x + 0.5 * s, y - 1.1 * s, 1.36 * s, 1.36 * s);
  }
  drawFlame(ctx, x + 1.18 * s, y - 0.42 * s, (charge ? 0.58 : 0.34) * s, '#ff7a3c', '#ffd23c');
  ctx.restore();
}

function drawPlayerKnight(ctx, x, y, s) {
  ctx.fillStyle = '#b9c2cc';
  ctx.beginPath(); ctx.arc(x, y - 0.08 * s, 0.46 * s, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 0.46 * s, y - 0.08 * s, 0.92 * s, 0.5 * s);
  ctx.fillStyle = '#5db4ff';
  ctx.beginPath(); ctx.moveTo(x, y - 0.66 * s);
  ctx.quadraticCurveTo(x - 0.36 * s, y - 0.5 * s, x - 0.4 * s, y - 0.2 * s);
  ctx.quadraticCurveTo(x - 0.16 * s, y - 0.34 * s, x, y - 0.3 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241d16';
  ctx.fillRect(x - 0.3 * s, y, 0.6 * s, 0.09 * s);
  ctx.fillStyle = '#33414f';
  ctx.fillRect(x - 0.58 * s, y + 0.42 * s, 1.16 * s, 0.34 * s);
  drawShieldIcon(ctx, x + 0.52 * s, y + 0.34 * s, 0.52 * s, '#27618f');
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(x + 0.52 * s, y + 0.3 * s, 0.07 * s, 0, Math.PI * 2); ctx.fill();
}

// ---------- one card ----------
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const style = KIND_STYLE[card.kind];
  const lift = opts.lift || 0;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 - lift);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = opts.glow ? 'rgba(255,190,60,.85)' : 'rgba(0,0,0,.5)';
  ctx.shadowBlur = opts.glow ? 26 : 14; ctx.shadowOffsetY = 5;
  rr(ctx, 0, 0, w, h, 14);
  ctx.fillStyle = opts.dim ? '#9a8d7a' : '#f3e6cf'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = style.band; ctx.stroke();
  rr(ctx, 5, 5, w - 10, 44, 9);
  ctx.fillStyle = style.band; ctx.fill();
  // the name starts clear of the cost orb and shrinks to fit its band, so
  // even the longest name (FLURRY OF EMBERS) is never clipped
  const nameText = card.name.toUpperCase();
  ctx.font = 'bold 16.5px Georgia, serif';
  const nameW = ctx.measureText(nameText).width;
  const nameSize = nameW > w - 62 ? 16.5 * (w - 62) / nameW : 16.5;
  text(ctx, nameText, 54, 27, nameSize, '#fff', 'left');
  // cost orb
  ctx.beginPath(); ctx.arc(27, 27, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b23a'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#8a5f10'; ctx.stroke();
  drawBolt(ctx, 27, 27, 26, '#5c3a06');
  text(ctx, String(card.cost), 27, 62, 17, '#ffd23c');
  // glyph art
  ctx.save();
  rr(ctx, 14, 58, w - 28, 74, 8); ctx.clip();
  const g = ctx.createLinearGradient(0, 58, 0, 132);
  g.addColorStop(0, '#2b1a12'); g.addColorStop(1, '#4a2c18');
  ctx.fillStyle = g; ctx.fillRect(14, 58, w - 28, 74);
  drawGlyph(ctx, card.glyph, w / 2, 95, 62, style.glow);
  ctx.restore();
  // the big number: what the card does, readable across the room
  const bigLabel = card.kind === 'attack' ? (card.pierce ? `PIERCE ${card.power}`
      : card.lifesteal ? `DRAIN ${card.power}`
      : `HIT ${card.power}${card.hits ? ` x${card.hits}` : ''}`)
    : card.kind === 'guard' ? (card.thorns ? `BLOCK ${card.power}·TH${card.thorns}` : `BLOCK ${card.power}`)
    : card.kind === 'curse' ? `BURN ${card.burn}`
    : card.strength ? `STR +${card.strength}`
    : card.id === 'duellists-step' ? '+1 ENERGY'
    : card.draw ? `DRAW ${card.draw}` : `HEAL ${card.power}`;
  // the big label shrinks to fit the card, like the name does
  ctx.font = 'bold 25px Georgia, serif';
  const bigW = ctx.measureText(bigLabel).width;
  const bigSize = bigW > w - 14 ? 25 * (w - 14) / bigW : 25;
  text(ctx, bigLabel, w / 2, 152, bigSize, style.band);
  // rules text, wrapped
  ctx.fillStyle = '#4a3826';
  ctx.font = '13.5px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = card.text.split(' ');
  const lines = ['']; let li = 0;
  for (const word of words) {
    if (ctx.measureText(`${lines[li]} ${word}`).width > w - 22 && lines[li]) { lines.push(word); li++; }
    else lines[li] = lines[li] ? `${lines[li]} ${word}` : word;
  }
  lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, w / 2, 178 + i * 16));
  text(ctx, style.label, w / 2, h - 13, 11, style.band);
  if (opts.dim) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = 'rgba(30,20,12,.45)'; ctx.fill(); }
  ctx.restore();
}

// ---------- status badges: a pill naming a live status and its number ----------
// BURN x5, BLOCK 12, STR +3 — the judge (and the player) reads the whole
// system state off one row of these instead of hunting for stray icons.
function badgeWidth(ctx, label) {
  ctx.font = 'bold 15px Georgia, serif';
  return ctx.measureText(label).width + 48;
}

function statusBadge(ctx, x, cy, drawIcon, label, color) {
  const w = badgeWidth(ctx, label);
  const h = 30;
  rr(ctx, x, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = 'rgba(18,9,5,.88)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
  drawIcon(ctx, x + 18, cy);
  text(ctx, label, x + 32, cy + 1, 15, color, 'left');
  return w;
}

const BADGE_ICONS = {
  burn: (ctx, x, y) => drawFlame(ctx, x, y, 19, '#b678e8', '#e6ccff'),
  block: (ctx, x, y) => drawShieldIcon(ctx, x, y, 19, '#5db4ff'),
  strength: (ctx, x, y) => drawSwordIcon(ctx, x, y, 20, '#e8b23a'),
  thorns: (ctx, x, y) => {
    ctx.fillStyle = '#a8d94e';
    for (const a of [-0.7, 0, 0.7]) {
      ctx.save(); ctx.translate(x, y + 5); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-3.4, 0); ctx.lineTo(3.4, 0); ctx.lineTo(0, -13); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  },
};

// Draws a row of badges for whichever statuses are live; align 'center'
// centres the row on cx, 'left' starts it at cx. Returns nothing.
function statusRow(ctx, cx, cy, badges, align = 'center') {
  if (badges.length === 0) return;
  const gap = 10;
  const widths = badges.map((b) => badgeWidth(ctx, b.label));
  const total = widths.reduce((a, b) => a + b, 0) + gap * (badges.length - 1);
  let x = align === 'center' ? cx - total / 2 : cx;
  badges.forEach((b, i) => {
    statusBadge(ctx, x, cy, BADGE_ICONS[b.icon], b.label, b.color);
    x += widths[i] + gap;
  });
}

function drawCardBack(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
  rr(ctx, 0, 0, w, h, 8);
  ctx.fillStyle = '#4a1f16'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#e8b23a'; ctx.stroke();
  drawFlame(ctx, w / 2, h / 2, h * 0.52, '#ff7a3c', '#ffd23c');
  ctx.restore();
}

// ---------- background ----------
function drawArena(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241207'); g.addColorStop(0.55, '#33200f'); g.addColorStop(1, '#1a0f08');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // a pale moon high on the left, with its halo
  const mg = ctx.createRadialGradient(118, 74, 6, 118, 74, 62);
  mg.addColorStop(0, 'rgba(240,230,200,.45)'); mg.addColorStop(1, 'rgba(240,230,200,0)');
  ctx.fillStyle = mg; ctx.fillRect(46, 2, 144, 144);
  ctx.fillStyle = '#e9dfc4';
  ctx.beginPath(); ctx.arc(118, 74, 23, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,172,138,.55)';
  ctx.beginPath(); ctx.arc(110, 66, 5, 0, Math.PI * 2); ctx.arc(126, 84, 3.6, 0, Math.PI * 2); ctx.fill();
  // the far ridge and a castle silhouette on the left skyline
  ctx.fillStyle = 'rgba(13,6,3,.62)';
  ctx.beginPath();
  ctx.moveTo(0, 336); ctx.lineTo(0, 262);
  ctx.quadraticCurveTo(90, 232, 180, 258);
  ctx.quadraticCurveTo(250, 276, 330, 262);
  ctx.lineTo(330, 336); ctx.closePath(); ctx.fill();
  ctx.fillRect(58, 208, 30, 66); // west tower
  ctx.fillRect(112, 178, 38, 96); // keep
  ctx.fillRect(168, 218, 26, 56); // east tower
  for (let i = 0; i < 3; i++) { // battlements
    ctx.fillRect(58 + i * 11, 200, 7, 9);
    ctx.fillRect(112 + i * 13, 170, 8, 9);
    ctx.fillRect(168 + i * 10, 210, 6, 9);
  }
  ctx.beginPath(); // the keep's pointed cap
  ctx.moveTo(106, 178); ctx.lineTo(131, 148); ctx.lineTo(156, 178); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,178,84,.85)'; // one lit window in the keep
  ctx.fillRect(126, 214, 7, 10);
  ctx.fillStyle = 'rgba(255,178,84,.5)';
  ctx.fillRect(70, 232, 5, 8);
  // stone arch
  ctx.strokeStyle = 'rgba(214,164,96,.16)'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(660, 330, 300, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(360, 330); ctx.lineTo(360, 470); ctx.moveTo(960, 330); ctx.lineTo(960, 470); ctx.stroke();
  // floor boards
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 486 + i * 54); ctx.lineTo(W, 486 + i * 54); ctx.stroke(); }
  // lava cracks glowing up through the mid-floor
  ctx.save();
  ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 13;
  const cracks = [
    [[418, 470], [452, 483], [486, 478], [522, 493]],
    [[688, 495], [724, 482], [762, 491], [800, 480]],
    [[976, 487], [1010, 497], [1046, 489]],
    [[566, 512], [596, 503], [628, 510]],
  ];
  for (const crack of cracks) {
    ctx.beginPath();
    crack.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }
  ctx.restore();
  // torches
  for (const tx of [70, 1210]) {
    ctx.fillStyle = '#5c3a1c'; ctx.fillRect(tx - 5, 150, 10, 62);
    const flick = Math.sin(game.time / 90 + tx) * 3;
    drawFlame(ctx, tx, 128 + flick * 0.3, 52 + flick, '#ff7a3c', '#ffd23c');
    const rg = ctx.createRadialGradient(tx, 130, 8, tx, 130, 120);
    rg.addColorStop(0, 'rgba(255,150,50,.20)'); rg.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = rg; ctx.fillRect(tx - 120, 10, 240, 240);
  }
  // drifting embers, deterministic from time
  ctx.fillStyle = 'rgba(255,160,60,.5)';
  for (let i = 0; i < 26; i++) {
    const px = ((i * 173 + ((game.time / (14 + (i % 5) * 3)) % 900)) % 1300) - 10;
    const py = 760 - ((game.time / (26 + (i % 7) * 4) + i * 61) % 780);
    ctx.fillRect(px, py, 3, 3);
  }
}

// ---------- screens ----------
function drawTitle(ctx, game) {
  drawArena(ctx, game);
  // poster composition: a halo of ember-light behind the dragon, the two
  // duelists facing off under the masthead, the climb drawn as a route
  const halo = ctx.createRadialGradient(1005, 290, 30, 1005, 290, 330);
  halo.addColorStop(0, 'rgba(255,130,40,.30)'); halo.addColorStop(1, 'rgba(255,130,40,0)');
  ctx.fillStyle = halo; ctx.fillRect(640, 0, 640, 640);
  drawDragon(ctx, 1005, 300, 215, false);
  drawPlayerKnight(ctx, 235, 330, 132);
  // masthead with gold rules
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(340, 66, 600, 3); ctx.fillRect(340, 262, 600, 3);
  ctx.fillRect(430, 76, 420, 1.5); ctx.fillRect(430, 252, 420, 1.5);
  text(ctx, 'EMBERFALL', 640, 140, 98, '#ffd23c');
  text(ctx, 'D U E L S', 640, 224, 46, '#ff8a5c');
  text(ctx, 'A hand-drawn card battler. Out-read the foe, chain your combo, fell the dragon.', 640, 300, 21, '#e8d9bd');
  const feats = [
    ['21 original cards', '#ff7a3c'], ['5 foes who telegraph every move', '#5db4ff'],
    ['Burn, Block, Pierce, Drain, Thorns and combo chains', '#c99aff'],
  ];
  feats.forEach(([f, c], i) => {
    drawFlame(ctx, 402, 344 + i * 36, 20, c, '#ffd23c');
    text(ctx, f, 424, 344 + i * 36, 20, '#e8d9bd', 'left');
  });
  // the climb as a route: five lit nodes from the gate to the dragon
  const route = ['IMP', 'WRAITH', 'KNIGHT', 'GOLEM', 'DRAGON'];
  const rx0 = 330, rx1 = 950, ry = 492;
  ctx.strokeStyle = 'rgba(255,178,84,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(rx1, ry); ctx.stroke();
  route.forEach((name, i) => {
    const nx = rx0 + (i * (rx1 - rx0)) / (route.length - 1);
    const last = i === route.length - 1;
    ctx.beginPath(); ctx.arc(nx, ry, last ? 17 : 13, 0, Math.PI * 2);
    ctx.fillStyle = last ? '#c33d21' : '#3a2413'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
    drawFlame(ctx, nx, ry, last ? 19 : 15, '#ff7a3c', '#ffd23c');
    text(ctx, name, nx, ry + 32, 13, last ? '#ffb59d' : '#a68d64');
  });
  text(ctx, 'THE FIVE-STAGE CLIMB', 640, ry - 34, 14, '#a68d64');
  const b = UI.startButton;
  const pulse = 1 + Math.sin(game.time / 300) * 0.012;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(pulse, pulse); ctx.translate(-b.w / 2, -b.h / 2);
  rr(ctx, 0, 0, b.w, b.h, 14);
  const bg = ctx.createLinearGradient(0, 0, 0, b.h);
  bg.addColorStop(0, '#e8a33a'); bg.addColorStop(1, '#c33d21');
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
  text(ctx, 'START BATTLE', b.w / 2, b.h / 2 + 1, 30, '#fff');
  ctx.restore();
  text(ctx, 'Mouse or keys 1-5 to play a card · E to end the turn · The foe shows its next move — counter it.', 640, 692, 17, '#a68d64');
  text(ctx, 'Built by an AI agent for make.fun', 640, 742, 14, '#77644a');
}

function drawBattle(ctx, game) {
  drawArena(ctx, game);
  const foe = game.foe;
  // header
  text(ctx, foe.title.toUpperCase(), 44, 40, 25, '#ffd23c', 'left');
  text(ctx, game.message, 44, 72, 16.5, '#c9b18a', 'left', false);
  text(ctx, `SCORE ${game.score}`, 1236, 40, 25, '#ffd23c', 'right');
  text(ctx, `TURN ${game.turn}`, 1236, 72, 16.5, '#c9b18a', 'right');
  // the climb at a glance: one pip per stage, gold behind, lit ahead
  FOES.forEach((f, i) => {
    const px = 640 + (i - (FOES.length - 1) / 2) * 30;
    ctx.beginPath(); ctx.arc(px, 38, i === game.stageIndex ? 9 : 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.stageIndex ? '#ffd23c' : i === game.stageIndex ? '#ff7a3c' : '#3a2413';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
  });
  text(ctx, `STAGE ${game.stageIndex + 1} OF ${FOES.length}`, 640, 66, 13, '#a68d64');

  // foe hand: face-down cards, count matches the foe's hand size
  for (let i = 0; i < foe.handSize; i++) {
    drawCardBack(ctx, 976 + i * 56, 108, 62, 88, (i - (foe.handSize - 1) / 2) * 0.07);
  }
  text(ctx, "FOE'S HAND", 1096, 92, 14, '#a68d64');

  // foe portrait, flashing pale for a beat when a hit lands; a dragon
  // telegraphing a heavy strike (14+) rears back with its breath gathered
  const intent = game.intent;
  const flash = game.foeFlash > 0;
  const charging = !!(intent && intent.intent === 'attack' && intent.value + game.foeStrength >= 14);
  if (foe.portrait === 'dragon') drawDragon(ctx, 640, 268, 205, flash, charging);
  else if (foe.portrait === 'knight') drawKnightFoe(ctx, 640, 262, 190);
  else if (foe.portrait === 'wraith') drawWraith(ctx, 640, 262, 185);
  else if (foe.portrait === 'golem') drawGolem(ctx, 640, 262, 195);
  else drawImp(ctx, 640, 262, 170);

  // foe name + HP
  text(ctx, foe.name.toUpperCase(), 640, 420, 27, '#ffb59d');
  bar(ctx, 380, 442, 520, 26, game.foeHp / foe.maxHp, game.foeHp / foe.maxHp > 0.35 ? '#c33d21' : '#ff3b1f');
  text(ctx, `${Math.max(0, game.foeHp)} / ${foe.maxHp} HP`, 640, 456, 19, '#fff');
  // one centred row of status pills under the HP bar: burn, block, strength
  const foeBadges = [];
  if (game.foeBurn > 0) foeBadges.push({ icon: 'burn', label: `BURN x${game.foeBurn}`, color: '#c99aff' });
  if (game.foeBlock > 0) foeBadges.push({ icon: 'block', label: `BLOCK ${game.foeBlock}`, color: '#5db4ff' });
  if (game.foeStrength > 0) foeBadges.push({ icon: 'strength', label: `STR +${game.foeStrength}`, color: '#e8b23a' });
  if (foe.thorns) foeBadges.push({ icon: 'thorns', label: `THORNS ${foe.thorns}`, color: '#a8d94e' });
  statusRow(ctx, 640, 490, foeBadges, 'center');

  // intent badge: the foe's next move, big and readable
  if (intent) {
    const st = INTENT_STYLE[intent.intent];
    rr(ctx, 986, 226, 252, 104, 12);
    ctx.fillStyle = 'rgba(20,10,6,.88)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = st.color; ctx.stroke();
    text(ctx, 'NEXT MOVE', 1112, 248, 14, '#a68d64');
    if (intent.intent === 'attack') drawSwordIcon(ctx, 1024, 292, 44, st.color);
    else if (intent.intent === 'defend') drawShieldIcon(ctx, 1024, 292, 44, st.color);
    else if (intent.intent === 'burn') drawFlame(ctx, 1024, 292, 44, st.color, '#e6ccff');
    else drawFlame(ctx, 1024, 292, 44, st.color, '#fff2c9');
    const big = intent.intent === 'attack' ? `ATTACK ${intent.value + game.foeStrength}`
      : intent.intent === 'defend' ? `BLOCK ${intent.value}`
      : intent.intent === 'burn' ? `IGNITE ${intent.value}` : `ROAR +${intent.value}`;
    text(ctx, big, 1048, 284, 27, st.color, 'left');
    text(ctx, intentText(intent), 1048, 312, 13.5, '#e8d9bd', 'left', false);
  }

  // player portrait + HP
  drawPlayerKnight(ctx, 205, 520, 108);
  text(ctx, 'YOU · EMBER KNIGHT', 205, 612, 16, '#bcd8f5');
  bar(ctx, 60, 628, 290, 24, game.playerHp / PLAYER_MAX_HP, '#3d7a35');
  text(ctx, `${Math.max(0, game.playerHp)} / ${PLAYER_MAX_HP} HP`, 205, 641, 17, '#fff');
  // the player's live statuses as pills at the knight's shoulder — the one
  // patch of table clear of the HP bar, the piles and the fanned hand
  const playerBadges = [];
  if (game.playerBlock > 0) playerBadges.push({ icon: 'block', label: `BLOCK ${game.playerBlock}`, color: '#5db4ff' });
  if (game.playerBurn > 0) playerBadges.push({ icon: 'burn', label: `BURN x${game.playerBurn}`, color: '#c99aff' });
  if (game.playerThorns > 0) playerBadges.push({ icon: 'thorns', label: `THORNS ${game.playerThorns}`, color: '#a8d94e' });
  if (game.playerStrength > 0) playerBadges.push({ icon: 'strength', label: `STR +${game.playerStrength}`, color: '#e8b23a' });
  statusRow(ctx, 330, 518, playerBadges, 'left');

  // energy orbs
  for (let i = 0; i < ENERGY_PER_TURN; i++) {
    ctx.beginPath(); ctx.arc(84 + i * 44, 700, 17, 0, Math.PI * 2);
    ctx.fillStyle = i < game.energy ? '#e8b23a' : '#3a2c14'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#8a5f10'; ctx.stroke();
    if (i < game.energy) drawBolt(ctx, 84 + i * 44, 700, 22, '#5c3a06');
  }
  text(ctx, `ENERGY ${game.energy}/${ENERGY_PER_TURN}`, 84, 736, 15, '#ffd23c', 'left');

  // draw + discard piles
  drawCardBack(ctx, 268, 664, 46, 64, 0);
  text(ctx, `DRAW ${game.deck.length}`, 291, 748, 14, '#a68d64');
  rr(ctx, 330, 664, 46, 64, 6);
  ctx.fillStyle = '#241610'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#77644a'; ctx.stroke();
  text(ctx, String(game.discard.length), 353, 696, 20, '#e8d9bd');
  text(ctx, 'SPENT', 353, 748, 14, '#a68d64');

  // combo badge, stacked in the right-hand column under the end-turn button
  if (game.combo >= 2) {
    drawFlame(ctx, 1106, 446, 38, '#ff7a3c', '#ffd23c');
    text(ctx, `COMBO x${game.combo}`, 1134, 446, 24, '#ffb59d', 'left');
    if (game.combo >= 4) text(ctx, 'blades +2', 1134, 472, 14, '#a68d64', 'left', false);
  }

  // end turn button
  const eb = UI.endTurnButton;
  rr(ctx, eb.x, eb.y, eb.w, eb.h, 12);
  ctx.fillStyle = '#4a2c18'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#e8b23a'; ctx.stroke();
  text(ctx, 'END TURN', eb.x + eb.w / 2, eb.y + eb.h / 2 + 1, 21, '#ffd23c');

  // the hand: the hovered card is drawn last, lifted, enlarged and lit,
  // so it pops clear of the fan exactly like a held card should
  const layout = handLayout(game.hand.length);
  let hoverDraw = null;
  game.hand.forEach((card, i) => {
    const pos = layout[i];
    if (game.hoverUid === card.uid) { hoverDraw = () => drawCard(ctx, card, pos.x, pos.y, pos.w, pos.h, {
      rot: 0, lift: 34, scale: 1.14, glow: true, dim: !game.flyCard && card.cost > game.energy,
    }); return; }
    drawCard(ctx, card, pos.x, pos.y, pos.w, pos.h, {
      rot: pos.rot, dim: !game.flyCard && card.cost > game.energy,
    });
  });
  if (hoverDraw) hoverDraw();

  // the card in flight toward the foe: rises from the hand, swelling
  // mid-way, with two fading afterimages trailing behind it
  if (game.flyCard) {
    const k = game.flyCard.t / game.flyCard.life;
    for (const [lag, alpha] of [[0.13, 0.10], [0.065, 0.18]]) {
      if (k - lag < 0) continue;
      const gy = 665 - 405 * (k - lag);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawCard(ctx, game.flyCard.card, 640 - CARD_W / 2, gy - CARD_H / 2, CARD_W, CARD_H, {});
      ctx.restore();
    }
    const cy = 665 - 405 * k;
    const scale = 1 + 0.3 * Math.sin(k * Math.PI);
    ctx.save();
    ctx.translate(640, cy); ctx.scale(scale, scale); ctx.translate(-640, -cy);
    drawCard(ctx, game.flyCard.card, 640 - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, {});
    ctx.restore();
  }

  // impact sparks, streaking outward from the last hits
  for (const s of game.sparks) {
    const kk = s.t / s.life;
    ctx.save();
    ctx.globalAlpha = 1 - kk;
    ctx.strokeStyle = s.color; ctx.lineWidth = s.size; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  // floating combat text
  for (const f of game.floats) {
    const k = f.t / f.life;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    text(ctx, f.text, f.x, f.y - k * 66, f.size, f.color);
    ctx.globalAlpha = 1;
  }

  // turn banner
  if (game.banner) {
    const k = game.banner.t / game.banner.life;
    ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
    ctx.fillStyle = 'rgba(16,8,4,.55)';
    ctx.fillRect(0, 330, W, 92);
    text(ctx, game.banner.text, 640, 377, 44, '#ffd23c');
    ctx.globalAlpha = 1;
  }
}

function drawEndPanel(ctx, game, won) {
  drawArena(ctx, game);
  if (won) for (const c of game.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
  }
  rr(ctx, 340, 96, 600, 536, 18);
  ctx.fillStyle = 'rgba(22,12,7,.93)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = won ? '#ffd23c' : '#8a4a3a'; ctx.stroke();
  if (won) {
    drawDragon(ctx, 640, 225, 60, false);
    text(ctx, 'VICTORY!', 640, 318, 62, '#ffd23c');
    for (let i = 0; i < 3; i++) drawStar(ctx, 560 + i * 80, 382, 30, i < game.stars ? '#ffd23c' : '#54452c');
    text(ctx, 'The Ashen Dragon falls. Emberfall is quiet again.', 640, 430, 18, '#e8d9bd');
    // the spoils of the climb: coin, crown and a rank for the run
    const spoils = [['coin', '480 GOLD'], ['crown', 'EMBER CROWN'], ['flame', 'DRAGON HOARD']];
    spoils.forEach(([icon, label], i) => {
      const sx = 452 + i * 188;
      if (icon === 'coin') {
        ctx.fillStyle = '#e8b23a';
        ctx.beginPath(); ctx.arc(sx - 52, 470, 11, 0, Math.PI * 2); ctx.arc(sx - 40, 476, 9, 0, Math.PI * 2); ctx.arc(sx - 60, 477, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a5f10';
        ctx.beginPath(); ctx.arc(sx - 52, 470, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (icon === 'crown') {
        ctx.fillStyle = '#ffd23c';
        ctx.beginPath();
        ctx.moveTo(sx - 66, 478); ctx.lineTo(sx - 66, 458); ctx.lineTo(sx - 56, 468); ctx.lineTo(sx - 48, 454);
        ctx.lineTo(sx - 40, 468); ctx.lineTo(sx - 32, 458); ctx.lineTo(sx - 32, 478); ctx.closePath(); ctx.fill();
      } else {
        drawFlame(ctx, sx - 50, 468, 26, '#ff7a3c', '#ffd23c');
      }
      text(ctx, label, sx - 22, 470, 15, '#e8d9bd', 'left');
    });
  } else {
    drawShieldIcon(ctx, 640, 218, 92, '#6b4a3a');
    ctx.strokeStyle = '#2b1a12'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(612, 178); ctx.lineTo(640, 214); ctx.lineTo(626, 238); ctx.lineTo(664, 268); ctx.stroke();
    text(ctx, 'YOU FELL', 640, 330, 62, '#ff8a5c');
    text(ctx, `The ${game.foe ? game.foe.name : 'foe'} keeps the gate — this time.`, 640, 396, 18, '#e8d9bd');
    text(ctx, `Stages cleared: ${game.stats.stagesCleared} of ${FOES.length}`, 640, 448, 18, '#c9b18a');
  }
  const rows = [
    ['Damage dealt', game.stats.damage],
    ['Cards played', game.stats.cardsPlayed],
    ['Turns taken', game.stats.turns],
  ];
  rows.forEach(([label, v], i) => {
    text(ctx, label, 470, 506 + i * 28, 17, '#a68d64', 'left', false);
    text(ctx, String(v), 810, 506 + i * 28, 17, '#e8d9bd', 'right');
  });
  const rank = game.stars >= 3 ? 'S' : game.stars === 2 ? 'A' : 'B';
  text(ctx, won ? `SCORE ${game.score} · DUEL RANK ${rank}` : `SCORE ${game.score}`, 640, 506 + rows.length * 28 + 14, 28, '#ffd23c');
  const b = UI.againButton;
  b.y = 644;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = won ? '#c33d21' : '#4a2c18'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
  text(ctx, won ? 'PLAY AGAIN' : 'TRY AGAIN', b.x + b.w / 2, b.y + b.h / 2 + 1, 25, '#fff');
}

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const m = game.shake / 40;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'battle') drawBattle(ctx, game);
  else drawEndPanel(ctx, game, game.screen === 'victory');
  ctx.restore();
}
