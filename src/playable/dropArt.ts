import type { ItemCategory } from './types.ts';

export type DropRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export function getDropRarity(name: string): DropRarity {
  const k = name.toLowerCase();
  if (
    k.includes('reliquia') ||
    k.includes('jalea real') ||
    k.includes('amuleto volc') ||
    k.includes('armadura de hierro') ||
    k.includes('machete de hierro')
  ) {
    return 'epic';
  }
  if (
    k.includes('cristal volc') ||
    k.includes('vidrio volc') ||
    k.includes('polvo de cristal') ||
    k.includes('elixir') ||
    k.includes('poción') ||
    k.includes('tónico') ||
    k.includes('armadura de hueso') ||
    k.includes('casco') ||
    k.includes('catalejo') ||
    k.includes('collar') ||
    k.includes('capa') ||
    k.includes('botas') ||
    k.includes('guantes') ||
    k.includes('bengala') ||
    k.includes('bomba de humo') ||
    k.includes('radio') ||
    k.includes('bobina') ||
    k.includes('batería') ||
    k.includes('lingote') ||
    k.includes('linterna') ||
    k.includes('brújula')
  ) {
    return 'rare';
  }
  if (
    k.includes('hacha') ||
    k.includes('pico') ||
    k.includes('lanza') ||
    k.includes('arco') ||
    k.includes('escudo') ||
    k.includes('caña') ||
    k.includes('martillo') ||
    k.includes('armadura') ||
    k.includes('miel') ||
    k.includes('pastel') ||
    k.includes('brocheta') ||
    k.includes('guiso') ||
    k.includes('empanada') ||
    k.includes('pincho') ||
    k.includes('seda') ||
    k.includes('veneno') ||
    k.includes('pólvora') ||
    k.includes('mineral de hierro') ||
    k.includes('madera de ceniza') ||
    k.includes('antiséptico') ||
    k.includes('té de volcán') ||
    k.includes('clavo')
  ) {
    return 'uncommon';
  }
  return 'common';
}

export function getRarityGlowColor(rarity: DropRarity): string | null {
  switch (rarity) {
    case 'epic':
      return '#ffd26b';
    case 'rare':
      return '#72d8ff';
    case 'uncommon':
      return '#8de09b';
    default:
      return null;
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBottle(
  ctx: CanvasRenderingContext2D,
  liquid: string,
  highlight: string,
  cork = '#b08654',
  symbol?: 'cross' | 'bolt' | 'diamond' | 'wave' | 'ring',
) {
  // Cork
  ctx.fillStyle = cork;
  ctx.strokeStyle = '#24180c';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, -3, -10.5, 6, 3.6, 1);
  ctx.fill();
  ctx.stroke();

  // Glass flask body
  ctx.fillStyle = liquid;
  ctx.strokeStyle = '#1b1612';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-3.2, -7);
  ctx.lineTo(3.2, -7);
  ctx.lineTo(7.2, 3.5);
  ctx.quadraticCurveTo(7.6, 8.8, 0, 9.2);
  ctx.quadraticCurveTo(-7.6, 8.8, -7.2, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shine
  ctx.fillStyle = highlight;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(-2.8, 2.2, 1.5, 3.4, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (symbol === 'cross') {
    ctx.strokeStyle = '#fff5f2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2.8, 2.5);
    ctx.lineTo(2.8, 2.5);
    ctx.moveTo(0, -0.3);
    ctx.lineTo(0, 5.3);
    ctx.stroke();
  } else if (symbol === 'bolt') {
    ctx.fillStyle = '#fff4b0';
    ctx.beginPath();
    ctx.moveTo(1, -2);
    ctx.lineTo(-2.6, 2.4);
    ctx.lineTo(0.2, 2.4);
    ctx.lineTo(-1, 6.4);
    ctx.lineTo(2.8, 1.5);
    ctx.lineTo(0.2, 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === 'diamond') {
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.lineTo(3.2, 2.5);
    ctx.lineTo(0, 6.2);
    ctx.lineTo(-3.2, 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === 'wave') {
    ctx.strokeStyle = '#d4f8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.5, 2.8);
    ctx.quadraticCurveTo(0, -0.2, 3.5, 2.8);
    ctx.stroke();
  } else if (symbol === 'ring') {
    ctx.strokeStyle = '#e6cfff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 2.5, 2.7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWoodLog(
  ctx: CanvasRenderingContext2D,
  bark: string,
  grain: string,
  endFill: string,
  outline = '#24160a',
) {
  ctx.save();
  ctx.rotate(-0.18);
  ctx.fillStyle = bark;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, -10.5, -5.2, 20, 10.4, 3.2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = grain;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7.5, -1.8);
  ctx.lineTo(4.5, -1.8);
  ctx.moveTo(-6, 2);
  ctx.lineTo(3.5, 2);
  ctx.stroke();

  ctx.fillStyle = endFill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 3.2, 5.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(8.2, 0, 1.5, 2.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBowl(
  ctx: CanvasRenderingContext2D,
  bowlColor: string,
  fillColor: string,
  bits?: { x: number; y: number; r: number; c: string }[],
  steam = false,
) {
  // Bowl base
  ctx.fillStyle = bowlColor;
  ctx.strokeStyle = '#24160b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-9.5, -0.5);
  ctx.lineTo(9.5, -0.5);
  ctx.quadraticCurveTo(8.5, 8.2, 0, 8.6);
  ctx.quadraticCurveTo(-8.5, 8.2, -9.5, -0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Broth rim
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = '#3b2110';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, -0.5, 9.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (bits) {
    for (const b of bits) {
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (steam) {
    ctx.strokeStyle = 'rgba(244, 238, 224, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -4.5);
    ctx.quadraticCurveTo(-4.2, -7.2, -2.5, -9.5);
    ctx.moveTo(2.5, -4.8);
    ctx.quadraticCurveTo(1.2, -7.6, 3, -9.8);
    ctx.stroke();
  }
}

function drawRock(
  ctx: CanvasRenderingContext2D,
  base: string,
  top: string,
  outline = '#222424',
  oreDots?: { x: number; y: number; r: number; c: string }[],
) {
  ctx.fillStyle = base;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-9.5, 3);
  ctx.lineTo(-6.8, -5.8);
  ctx.lineTo(1.8, -8.8);
  ctx.lineTo(9.4, -3.2);
  ctx.lineTo(7.4, 6.4);
  ctx.lineTo(-2.5, 8.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(-6.2, -5.1);
  ctx.lineTo(1.6, -7.8);
  ctx.lineTo(3.8, -2);
  ctx.lineTo(-3.8, -0.5);
  ctx.closePath();
  ctx.fill();

  if (oreDots) {
    for (const d of oreDots) {
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Draws a crisp, recognizable painterly Canvas 2D icon centered at (0, 0),
 * roughly ~22x22 px so every floor drop reads unmistakably on phone & TV.
 */
export function drawFloorDropIcon(
  ctx: CanvasRenderingContext2D,
  name: string,
  category: ItemCategory,
) {
  const key = name.toLowerCase();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // --- HERRAMIENTAS / ARMAS ---
  if (key.includes('hacha')) {
    ctx.strokeStyle = '#6c492a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 9);
    ctx.lineTo(5, -7);
    ctx.stroke();
    ctx.strokeStyle = '#a37546';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#9aa5ad';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(9, -10, 10, -2);
    ctx.lineTo(3.5, 1);
    ctx.lineTo(-2, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d8e3eb';
    ctx.beginPath();
    ctx.moveTo(4.5, -8.5);
    ctx.quadraticCurveTo(8, -7, 8.6, -3);
    ctx.lineTo(5.6, -2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (key.includes('pico')) {
    ctx.strokeStyle = '#6e4b2e';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-7, 9);
    ctx.lineTo(4, -6);
    ctx.stroke();
    ctx.fillStyle = '#e8dec8';
    ctx.strokeStyle = '#262119';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.quadraticCurveTo(1, -11, 10, -2);
    ctx.lineTo(7, 0.8);
    ctx.quadraticCurveTo(0, -5.5, -6.5, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (key.includes('martillo')) {
    ctx.strokeStyle = '#704b2a';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-7, 9);
    ctx.lineTo(4, -5);
    ctx.stroke();
    ctx.save();
    ctx.rotate(-0.68);
    ctx.fillStyle = '#7f8c94';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -2, -10.5, 11, 6, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (key.includes('lanza')) {
    ctx.strokeStyle = '#704b2c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 9);
    ctx.lineTo(6, -6);
    ctx.stroke();
    ctx.fillStyle = '#b4c6d1';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3, -8.5);
    ctx.lineTo(10.5, -10.5);
    ctx.lineTo(8.5, -3);
    ctx.lineTo(4.2, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#cf4a3a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(1.8, -3.5);
    ctx.lineTo(4.6, -0.8);
    ctx.stroke();
    return;
  }

  if (key.includes('machete')) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.lineTo(-4, 3);
    ctx.stroke();
    ctx.fillStyle = '#aabbc7';
    ctx.strokeStyle = '#1d2429';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(8, -10);
    ctx.lineTo(10.8, -4.8);
    ctx.lineTo(-0.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#eaf4fa';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1, 2);
    ctx.lineTo(8, -7);
    ctx.stroke();
    return;
  }

  if (key.includes('arco')) {
    ctx.strokeStyle = '#855a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, 8);
    ctx.quadraticCurveTo(-7, -7, 7, -8);
    ctx.stroke();
    ctx.strokeStyle = '#e5dbc3';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, 8);
    ctx.lineTo(7, -8);
    ctx.stroke();
    ctx.strokeStyle = '#6e4b2e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.lineTo(8, -5);
    ctx.stroke();
    ctx.fillStyle = '#b4c6d1';
    ctx.beginPath();
    ctx.moveTo(6, -6.5);
    ctx.lineTo(10.5, -6.8);
    ctx.lineTo(8.5, -2.8);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (key.includes('flecha')) {
    ctx.strokeStyle = '#7d5632';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(7, -7);
    ctx.stroke();
    ctx.fillStyle = '#b8c8d1';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.5, -8.5);
    ctx.lineTo(10, -10);
    ctx.lineTo(8.5, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8963c';
    ctx.beginPath();
    ctx.moveTo(-6.5, 4.5);
    ctx.lineTo(-10, 9.5);
    ctx.lineTo(-4.5, 7.5);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (key.includes('caña')) {
    ctx.strokeStyle = '#7d5632';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-9, 9);
    ctx.quadraticCurveTo(-3, -4, 8, -9);
    ctx.stroke();
    ctx.strokeStyle = '#e0d9c8';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2, 1.5]);
    ctx.beginPath();
    ctx.moveTo(8, -9);
    ctx.lineTo(8, 5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#dce8f0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(6.6, 5.4, 1.7, 0, Math.PI);
    ctx.stroke();
    return;
  }

  if (key.includes('antorcha')) {
    ctx.strokeStyle = '#6e4b2e';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-6, 9);
    ctx.lineTo(2, -2);
    ctx.stroke();
    ctx.fillStyle = '#e05b24';
    ctx.beginPath();
    ctx.moveTo(3, -10.5);
    ctx.quadraticCurveTo(8.2, -5.5, 3.8, -1.5);
    ctx.quadraticCurveTo(-1.2, -3.5, 3, -10.5);
    ctx.fill();
    ctx.fillStyle = '#ffd566';
    ctx.beginPath();
    ctx.moveTo(3.2, -8);
    ctx.quadraticCurveTo(6, -5, 3.5, -2.5);
    ctx.quadraticCurveTo(1, -4, 3.2, -8);
    ctx.fill();
    return;
  }

  if (key.includes('escudo')) {
    ctx.fillStyle = '#855834';
    ctx.strokeStyle = '#24180e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(9, -6.5);
    ctx.lineTo(9, 1);
    ctx.quadraticCurveTo(8.5, 7, 0, 10.2);
    ctx.quadraticCurveTo(-8.5, 7, -9, 1);
    ctx.lineTo(-9, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9a15b';
    ctx.strokeStyle = '#3c2614';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (key.includes('mochila')) {
    ctx.fillStyle = '#7c6340';
    ctx.strokeStyle = '#241c12';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -7.5, -7, 15, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9e8054';
    roundRectPath(ctx, -7.5, -8.5, 15, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5b869';
    roundRectPath(ctx, -1.6, -2.8, 3.2, 4, 1);
    ctx.fill();
    return;
  }

  if (key.includes('armadura')) {
    const fill = key.includes('hierro') ? '#87959e' : key.includes('hueso') ? '#e3dac5' : '#966139';
    const hi = key.includes('hierro') ? '#c4d3db' : key.includes('hueso') ? '#f8f2e4' : '#bf8456';
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1e1914';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -8.5);
    ctx.lineTo(-2.5, -9.2);
    ctx.lineTo(0, -6.5);
    ctx.lineTo(2.5, -9.2);
    ctx.lineTo(6, -8.5);
    ctx.lineTo(10, -3.5);
    ctx.lineTo(6.2, 0.2);
    ctx.lineTo(6.2, 9);
    ctx.lineTo(-6.2, 9);
    ctx.lineTo(-6.2, 0.2);
    ctx.lineTo(-10, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hi;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-3.4, -4, 6.8, 9);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#2b2218';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, 3.5);
    ctx.lineTo(6, 3.5);
    ctx.stroke();
    return;
  }

  if (key.includes('casco')) {
    ctx.fillStyle = '#8e9ba1';
    ctx.strokeStyle = '#1f2526';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 2, 8.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5e6a70';
    roundRectPath(ctx, -10, 1.5, 20, 3.4, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd475';
    ctx.beginPath();
    ctx.arc(0, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (key.includes('capa')) {
    ctx.fillStyle = '#704a32';
    ctx.strokeStyle = '#21140c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4.5, -8.5);
    ctx.lineTo(4.5, -8.5);
    ctx.lineTo(9.5, 8.5);
    ctx.lineTo(0, 6.5);
    ctx.lineTo(-9.5, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e3d8c2';
    ctx.beginPath();
    ctx.ellipse(0, -7.2, 5.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (key.includes('botas')) {
    ctx.fillStyle = '#8f5a30';
    ctx.strokeStyle = '#2c190a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6.5, -8);
    ctx.lineTo(1.5, -8);
    ctx.lineTo(1.5, 2);
    ctx.lineTo(8.5, 4);
    ctx.lineTo(8.5, 8);
    ctx.lineTo(-6.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#d9a559';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6.2, -4);
    ctx.lineTo(1.2, -4);
    ctx.stroke();
    return;
  }

  if (key.includes('guantes')) {
    ctx.fillStyle = '#a86f3e';
    ctx.strokeStyle = '#2e1b0b';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -6.5, -4, 12, 11.5, 3);
    ctx.fill();
    ctx.stroke();
    for (const fx of [-4.5, -1.5, 1.5, 4.2]) {
      roundRectPath(ctx, fx - 1.3, -8.5, 2.6, 5.5, 1.2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#e0c08f';
    ctx.fillRect(-5.8, 3.5, 10.6, 2);
    return;
  }

  if (key.includes('catalejo')) {
    ctx.save();
    ctx.rotate(-0.68);
    ctx.fillStyle = '#c99640';
    ctx.strokeStyle = '#3b2809';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -10.5, -3.5, 21, 7, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5e4012';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -3.2);
    ctx.lineTo(-3, 3.2);
    ctx.moveTo(4, -3.2);
    ctx.lineTo(4, 3.2);
    ctx.stroke();
    ctx.fillStyle = '#8ce7ff';
    ctx.beginPath();
    ctx.ellipse(9.5, 0, 1.6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (key.includes('collar')) {
    ctx.strokeStyle = '#c9b489';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 7.2, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = '#f0e7d1';
    ctx.strokeStyle = '#4f4432';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-4.2, 4.2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4.2, 4.2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9e82';
    ctx.beginPath();
    ctx.arc(0, 6.2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (key.includes('amuleto')) {
    ctx.strokeStyle = '#d9a552';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5.5, -8.5);
    ctx.lineTo(0, -3);
    ctx.lineTo(5.5, -8.5);
    ctx.stroke();
    ctx.fillStyle = '#e04c2d';
    ctx.strokeStyle = '#3d1108';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(7, 2);
    ctx.lineTo(0, 9.2);
    ctx.lineTo(-7, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(3.4, 2);
    ctx.lineTo(0, 6);
    ctx.lineTo(-3.4, 2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (key.includes('brújula')) {
    ctx.fillStyle = '#b89253';
    ctx.strokeStyle = '#2c2010';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0.5, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0e6d2';
    ctx.beginPath();
    ctx.arc(0, 0.5, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9493b';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(2.2, 0.5);
    ctx.lineTo(-2.2, 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#36424a';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(2.2, 0.5);
    ctx.lineTo(-2.2, 0.5);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (key.includes('linterna')) {
    ctx.strokeStyle = '#5b666b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -6, 3.8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#485257';
    ctx.strokeStyle = '#181c1e';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -5.5, -6, 11, 14, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7be8ff';
    roundRectPath(ctx, -3.5, -3.5, 7, 8.5, 1);
    ctx.fill();
    ctx.fillStyle = '#f0fdff';
    ctx.beginPath();
    ctx.arc(0, 0.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (key.includes('bomba de humo')) {
    ctx.fillStyle = '#464d52';
    ctx.strokeStyle = '#181b1d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-0.5, 1.8, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c9b489';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -5.8);
    ctx.quadraticCurveTo(2, -9.5, 5.5, -8);
    ctx.stroke();
    ctx.fillStyle = '#e1e7eb';
    ctx.beginPath();
    ctx.arc(6.5, -7.8, 2.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (key.includes('bengala')) {
    ctx.fillStyle = '#c9382b';
    ctx.strokeStyle = '#380c08';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -3.8, -3, 7.6, 12.2, 1.6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0e8d6';
    ctx.fillRect(-3.5, 2.2, 7, 2.4);
    ctx.fillStyle = '#ff7336';
    ctx.beginPath();
    ctx.arc(0, -6.5, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(0, -6.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // --- RADIO / PIEZAS ---
  if (key.includes('radio')) {
    ctx.strokeStyle = '#a6b6bc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, -3);
    ctx.lineTo(8.5, -10);
    ctx.stroke();
    ctx.fillStyle = '#4f5b5e';
    ctx.strokeStyle = '#181f21';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -9, -3.5, 18, 12, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1d2b26';
    ctx.fillRect(-6.5, -1, 8.5, 4.8);
    ctx.fillStyle = '#e0913b';
    ctx.beginPath();
    ctx.arc(5, 1.4, 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (key.includes('bobina')) {
    ctx.fillStyle = '#c9743c';
    ctx.strokeStyle = '#381d0b';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -7.5, -5.5, 15, 11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f2b179';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -2.5);
    ctx.lineTo(6, -2.5);
    ctx.moveTo(-6, 0.5);
    ctx.lineTo(6, 0.5);
    ctx.moveTo(-6, 3.2);
    ctx.lineTo(6, 3.2);
    ctx.stroke();
    ctx.fillStyle = '#636c70';
    ctx.fillRect(-8.5, -6, 2.6, 12);
    ctx.fillRect(5.9, -6, 2.6, 12);
    return;
  }

  if (key.includes('batería')) {
    ctx.fillStyle = '#3a4c54';
    ctx.strokeStyle = '#141c20';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -8.2, -4.5, 16.4, 12.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9493b';
    ctx.fillRect(-5.8, -7.2, 3.6, 3);
    ctx.fillStyle = '#9aa8b0';
    ctx.fillRect(2.2, -7.2, 3.6, 3);
    ctx.fillStyle = '#f5c65b';
    ctx.beginPath();
    ctx.moveTo(0.8, -2);
    ctx.lineTo(-2.8, 2.2);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-1, 6.2);
    ctx.lineTo(3, 1.4);
    ctx.lineTo(0.2, 1.4);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // --- MADERAS Y CONSTRUCCIÓN ---
  if (key.includes('madera de palma')) {
    drawWoodLog(ctx, '#b58d5a', '#e0be8d', '#e8cfa6', '#3d2c16');
    return;
  }
  if (key.includes('madera de roble')) {
    drawWoodLog(ctx, '#7c4e2a', '#a87042', '#cc9d6a', '#2c1a0c');
    return;
  }
  if (key.includes('madera de manglar')) {
    drawWoodLog(ctx, '#524634', '#728258', '#8a7a60', '#211c14');
    return;
  }
  if (key.includes('madera de ceniza')) {
    drawWoodLog(ctx, '#3b3634', '#cf6e3c', '#635652', '#171313');
    return;
  }
  if (key.includes('tronco')) {
    drawWoodLog(ctx, '#6e4b2d', '#9c6e44', '#c9a071', '#24160a');
    return;
  }
  if (key.includes('madera seca')) {
    ctx.strokeStyle = '#332515';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(-8, 5);
    ctx.lineTo(8, -5);
    ctx.moveTo(-7, -5);
    ctx.lineTo(8, 5);
    ctx.stroke();
    ctx.strokeStyle = '#b89a73';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    return;
  }
  if (key.includes('madera')) {
    drawWoodLog(ctx, '#6b4829', '#996b42', '#c79e6f', '#24160a');
    return;
  }
  if (key.includes('tablon')) {
    ctx.fillStyle = '#b3824c';
    ctx.strokeStyle = '#382512';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -10, -6.5, 20, 5.5, 1.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#996b38';
    roundRectPath(ctx, -9.5, 1, 19.5, 5.5, 1.4);
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('clavo')) {
    ctx.strokeStyle = '#9aa4ab';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(5, 7);
    ctx.moveTo(2, -6);
    ctx.lineTo(8.5, 3);
    ctx.stroke();
    ctx.fillStyle = '#d4dee4';
    ctx.strokeStyle = '#252e33';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-4.5, -5.5, 3.2, 1.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(1.5, -6.2, 3.2, 1.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // --- PIEDRAS, MINERALES, CRISTALES ---
  if (key.includes('carbón')) {
    drawRock(ctx, '#2d3133', '#5a6266', '#111314', [{ x: 2.5, y: 2.8, r: 1.6, c: '#eb7238' }]);
    return;
  }
  if (key.includes('pedernal')) {
    drawRock(ctx, '#465866', '#8ab3cc', '#182129');
    return;
  }
  if (key.includes('piedra afilada')) {
    ctx.fillStyle = '#8d9699';
    ctx.strokeStyle = '#1f2326';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7.5, 3.5);
    ctx.lineTo(0, 9.5);
    ctx.lineTo(-7.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c5ced1';
    ctx.beginPath();
    ctx.moveTo(0, -9.2);
    ctx.lineTo(6.6, 3.2);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (key.includes('lingote')) {
    ctx.fillStyle = '#8b98a1';
    ctx.strokeStyle = '#1c2226';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-9, 3.5);
    ctx.lineTo(-5, -4.5);
    ctx.lineTo(5, -4.5);
    ctx.lineTo(9, 3.5);
    ctx.lineTo(5.8, 6.8);
    ctx.lineTo(-5.8, 6.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d2dfe8';
    ctx.beginPath();
    ctx.moveTo(-5, -4.5);
    ctx.lineTo(5, -4.5);
    ctx.lineTo(2.8, 0);
    ctx.lineTo(-2.8, 0);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (key.includes('mineral de hierro') || (key.includes('hierro') && !key.includes('armadura'))) {
    drawRock(ctx, '#5e5d59', '#8c8a84', '#1d1d1b', [
      { x: -2.8, y: 0, r: 2.1, c: '#db8c53' },
      { x: 2.8, y: -2, r: 1.8, c: '#e8a26d' },
      { x: 1.5, y: 3.5, r: 1.9, c: '#c97d49' },
    ]);
    return;
  }
  if (key.includes('polvo de cristal')) {
    ctx.fillStyle = '#63dcff';
    ctx.strokeStyle = '#164554';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-9, 6.5);
    ctx.lineTo(-2.5, -5.5);
    ctx.lineTo(2.8, -3.5);
    ctx.lineTo(9, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfcff';
    ctx.beginPath();
    ctx.arc(-2, 1.5, 1.3, 0, Math.PI * 2);
    ctx.arc(3, 3, 1.2, 0, Math.PI * 2);
    ctx.arc(0.5, -1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('vidrio volc')) {
    drawRock(ctx, '#2c2436', '#695380', '#120d17', [{ x: -2, y: -2, r: 1.5, c: '#e0c6fc' }]);
    return;
  }
  if (key.includes('cristal')) {
    ctx.strokeStyle = '#112d38';
    ctx.lineWidth = 1.3;
    ctx.fillStyle = '#38a1c7';
    ctx.beginPath();
    ctx.moveTo(-6.5, 7);
    ctx.lineTo(-4.2, -3.5);
    ctx.lineTo(0, 0.5);
    ctx.lineTo(-1.8, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#66deff';
    ctx.beginPath();
    ctx.moveTo(-2.5, 7.8);
    ctx.lineTo(0.8, -9.2);
    ctx.lineTo(5.2, 1.5);
    ctx.lineTo(1.8, 8.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0faff';
    ctx.beginPath();
    ctx.arc(0.6, -2.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('pólvora')) {
    ctx.fillStyle = '#474c52';
    ctx.strokeStyle = '#181b1e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8.5, 6.8);
    ctx.lineTo(-3, -4);
    ctx.lineTo(3, -4);
    ctx.lineTo(8.5, 6.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8b47';
    ctx.beginPath();
    ctx.arc(0, 0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c068';
    ctx.beginPath();
    ctx.arc(-3, 3.8, 1.3, 0, Math.PI * 2);
    ctx.arc(3.2, 3.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('sal marina')) {
    ctx.fillStyle = '#f2f5f5';
    ctx.strokeStyle = '#64737a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8, 6.5);
    ctx.lineTo(-2.2, -5.5);
    ctx.lineTo(3, -3.5);
    ctx.lineTo(8, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2, 2.5, 1.4, 0, Math.PI * 2);
    ctx.arc(2.8, 3, 1.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('piedra')) {
    drawRock(ctx, '#737875', '#adb3ad', '#222423');
    return;
  }
  if (key.includes('reliquia')) {
    ctx.fillStyle = '#e0ae45';
    ctx.strokeStyle = '#473107';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#54d6e8';
    ctx.strokeStyle = '#17444d';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-4.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // --- MATERIALES ORGÁNICOS ---
  if (key.includes('cuerda')) {
    ctx.strokeStyle = '#544020';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.6, 5.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#c4a168';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#91723e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.8, 2.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (key.includes('fibra')) {
    ctx.strokeStyle = '#405926';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7, 6.5);
    ctx.quadraticCurveTo(-1, -2, 6, -7);
    ctx.moveTo(-3.5, 7.5);
    ctx.quadraticCurveTo(2, 0, 8, -2.5);
    ctx.stroke();
    ctx.strokeStyle = '#98b86a';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#d8c28a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-3.5, 1.5);
    ctx.lineTo(3.5, 3);
    ctx.stroke();
    return;
  }
  if (key.includes('resina')) {
    ctx.fillStyle = '#db8a23';
    ctx.strokeStyle = '#422506';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(7.5, -1, 6.2, 4.8);
    ctx.quadraticCurveTo(4.5, 9, 0, 9);
    ctx.quadraticCurveTo(-4.5, 9, -6.2, 4.8);
    ctx.quadraticCurveTo(-7.5, -1, 0, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(-2, 1.5, 1.8, 3.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (key.includes('brea')) {
    ctx.fillStyle = '#252429';
    ctx.strokeStyle = '#0d0c0f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(7.5, -1, 6.5, 4.5);
    ctx.quadraticCurveTo(4.5, 8.8, 0, 8.8);
    ctx.quadraticCurveTo(-4.5, 8.8, -6.5, 4.5);
    ctx.quadraticCurveTo(-7.5, -1, 0, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#6c6a75';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.2, -1);
    ctx.quadraticCurveTo(-2, -3.5, 0, -4);
    ctx.stroke();
    return;
  }
  if (key.includes('hueso')) {
    ctx.strokeStyle = '#3d362b';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(6, -6);
    ctx.stroke();
    ctx.strokeStyle = '#f0e8d5';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    for (const [bx, by] of [
      [-7.2, 4.8],
      [-4.8, 7.2],
      [4.8, -7.2],
      [7.2, -4.8],
    ]) {
      ctx.fillStyle = '#f0e8d5';
      ctx.strokeStyle = '#40382d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  if (key.includes('piel')) {
    ctx.fillStyle = '#9e6b3e';
    ctx.strokeStyle = '#2e1d0f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8.5, -6.5);
    ctx.quadraticCurveTo(0, -4.5, 8.5, -6.5);
    ctx.lineTo(6.8, 6.8);
    ctx.quadraticCurveTo(0, 5.2, -6.8, 6.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c99663';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5, -2.5);
    ctx.lineTo(5, -2.5);
    ctx.stroke();
    return;
  }
  if (key.includes('tela')) {
    ctx.fillStyle = '#ded0b6';
    ctx.strokeStyle = '#3d3529';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -5.5);
    ctx.lineTo(8.5, -7);
    ctx.lineTo(6.5, 6.8);
    ctx.lineTo(-8.5, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#a89676';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 2]);
    ctx.beginPath();
    ctx.moveTo(-5.5, -1);
    ctx.lineTo(5, -2);
    ctx.moveTo(-6, 2.5);
    ctx.lineTo(4.5, 2);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  if (key.includes('seda')) {
    ctx.fillStyle = '#f0f5f7';
    ctx.strokeStyle = '#56626b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8.5, 0);
    ctx.quadraticCurveTo(0, -7.8, 8.5, 0);
    ctx.quadraticCurveTo(0, 7.8, -8.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9fb0ba';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(0, -3.5, 5, 0);
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(0, 3.5, 5, 0);
    ctx.stroke();
    return;
  }
  if (key.includes('pluma')) {
    ctx.fillStyle = '#5fb4d9';
    ctx.strokeStyle = '#163645';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, 6.5);
    ctx.quadraticCurveTo(-5.5, -5.5, 8.2, -8.2);
    ctx.quadraticCurveTo(5.5, 3, -6, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f0e8d6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, 8.2);
    ctx.lineTo(6.5, -6.5);
    ctx.stroke();
    return;
  }
  if (key.includes('colmillo')) {
    ctx.fillStyle = '#f2e8d0';
    ctx.strokeStyle = '#403627';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, 7.5);
    ctx.quadraticCurveTo(-4, -3.5, 7.5, -8.2);
    ctx.quadraticCurveTo(4.2, 2.5, -7, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('caparazón')) {
    ctx.fillStyle = '#527040';
    ctx.strokeStyle = '#1d2916';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 5, 8.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#8eb372';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -1.5);
    ctx.lineTo(0, 1);
    ctx.lineTo(4, -1.5);
    ctx.moveTo(0, 1);
    ctx.lineTo(0, 5);
    ctx.stroke();
    return;
  }
  if (key.includes('hierba')) {
    ctx.strokeStyle = '#36693b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 8.5);
    ctx.lineTo(0, -4.5);
    ctx.stroke();
    ctx.fillStyle = '#5bb06a';
    ctx.strokeStyle = '#1d3b22';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(-4.2, 0.5, 4.2, 2.4, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6ec97c';
    ctx.beginPath();
    ctx.ellipse(4.2, -1, 4.2, 2.4, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7e599';
    ctx.beginPath();
    ctx.arc(0, -6.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // --- POCIONES, ELIXIRES, MEDICINA ---
  if (key.includes('poción de vida')) {
    drawBottle(ctx, '#d94646', '#ffc2c2', '#a88154', 'cross');
    return;
  }
  if (key.includes('poción de vigor')) {
    drawBottle(ctx, '#3a9cd9', '#b8e8ff', '#a88154', 'bolt');
    return;
  }
  if (key.includes('poción de velocidad')) {
    drawBottle(ctx, '#46c2a5', '#c7fff0', '#a88154', 'wave');
    return;
  }
  if (key.includes('elixir de fuerza')) {
    drawBottle(ctx, '#e0702b', '#ffd5a8', '#a88154', 'diamond');
    return;
  }
  if (key.includes('elixir de sombra')) {
    drawBottle(ctx, '#58347a', '#d7b5f5', '#6b5c7a', 'ring');
    return;
  }
  if (key.includes('tónico de pesca')) {
    drawBottle(ctx, '#2f85a8', '#b5ecff', '#a88154', 'wave');
    return;
  }
  if (key.includes('antiséptico')) {
    drawBottle(ctx, '#4fa67c', '#c7ffe4', '#a88154', 'cross');
    return;
  }
  if (key.includes('veneno')) {
    drawBottle(ctx, '#7c4fa3', '#d7a8ff', '#9c7a4c', 'ring');
    return;
  }
  if (key.includes('aceite de coco')) {
    drawBottle(ctx, '#f0dfa8', '#fffce8', '#a88154');
    return;
  }
  if (key.includes('vendaje')) {
    ctx.save();
    ctx.rotate(-0.2);
    ctx.fillStyle = '#ebe3d3';
    ctx.strokeStyle = '#332d23';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, -9.2, -4.8, 18.4, 9.6, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c9493b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(0, 3);
    ctx.moveTo(-3, 0);
    ctx.lineTo(3, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (key.includes('té de volcán')) {
    drawBowl(ctx, '#5e2820', '#ff7336', undefined, true);
    return;
  }
  if (key.includes('té calmante') || key.includes('infusión')) {
    drawBowl(ctx, '#689e83', '#8ad697', undefined, true);
    return;
  }
  if (key.includes('té helado')) {
    ctx.fillStyle = '#63b5a8';
    ctx.strokeStyle = '#183833';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, -6.5);
    ctx.lineTo(5.8, -6.5);
    ctx.lineTo(4.2, 8.2);
    ctx.lineTo(-4.2, 8.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e6fcff';
    ctx.fillRect(-2.6, -3, 3, 3);
    ctx.fillRect(0.5, 1, 2.8, 2.8);
    ctx.strokeStyle = '#d95f43';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(1.5, -6.5);
    ctx.lineTo(5.2, -10.5);
    ctx.stroke();
    return;
  }

  // --- COMIDA Y BEBIDA ---
  if (key.includes('jalea real')) {
    ctx.fillStyle = '#d9a13b';
    ctx.strokeStyle = '#452f06';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, -5, -9, 10, 3.6, 1.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffbe33';
    ctx.strokeStyle = '#593800';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -7, -5.8, 14, 14, 5.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(0, 1.2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('miel')) {
    ctx.fillStyle = '#c79e65';
    ctx.strokeStyle = '#422d14';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, -4.5, -9, 9, 3.5, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e69e2e';
    ctx.strokeStyle = '#4d2c08';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -6.5, -5.8, 13, 13.8, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffd670';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4.8, -0.5);
    ctx.lineTo(4.8, -0.5);
    ctx.stroke();
    return;
  }
  if (key.includes('agua de coco') || (key.includes('coco') && !key.includes('pan de coco'))) {
    ctx.fillStyle = '#6b4426';
    ctx.strokeStyle = '#24160b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0.8, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = key.includes('agua de coco') ? '#ccefff' : '#9c6b41';
    if (key.includes('agua de coco')) {
      ctx.beginPath();
      ctx.ellipse(0, -4.5, 5.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4fb36b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1.5, -4.5);
      ctx.lineTo(5.8, -10.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2e1b0e';
      ctx.beginPath();
      ctx.arc(-2.5, 2, 1.3, 0, Math.PI * 2);
      ctx.arc(2, 3.2, 1.3, 0, Math.PI * 2);
      ctx.arc(0.5, -0.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (key.includes('agua')) {
    ctx.fillStyle = '#4f9cc2';
    ctx.strokeStyle = '#132e3d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9.2);
    ctx.quadraticCurveTo(8, -0.5, 7, 4.5);
    ctx.quadraticCurveTo(5.5, 9, 0, 9);
    ctx.quadraticCurveTo(-5.5, 9, -7, 4.5);
    ctx.quadraticCurveTo(-8, -0.5, 0, -9.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c4edff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2.8, 3);
    ctx.quadraticCurveTo(-3, 0, -1, -2.5);
    ctx.stroke();
    return;
  }
  if (key.includes('jugo')) {
    ctx.fillStyle = '#f5b33d';
    ctx.strokeStyle = '#523508';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, -5.5);
    ctx.lineTo(5.8, -5.5);
    ctx.lineTo(4.2, 8.2);
    ctx.lineTo(-4.2, 8.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#52a84a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1.8, -5.5);
    ctx.lineTo(5.5, -10.5);
    ctx.stroke();
    return;
  }
  if (key.includes('bayas rojas') || key.includes('bayas negras')) {
    const black = key.includes('negras');
    const c1 = black ? '#482e5c' : '#d64536';
    const c2 = black ? '#301d3d' : '#b53124';
    const hi = black ? '#c2a1d9' : '#ffb8ad';
    const stroke = black ? '#170c1f' : '#3d120e';
    ctx.fillStyle = '#4c8f46';
    ctx.beginPath();
    ctx.ellipse(-3, -6.5, 4.5, 2.2, 0.3, 0, Math.PI * 2);
    ctx.ellipse(3, -6.5, 4.5, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    for (const [bx, by, c] of [
      [-4, 0, c1],
      [4, 0, c2],
      [0, 4.5, c1],
    ] as [number, number, string][]) {
      ctx.fillStyle = c;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(bx - 1.3, by - 1.4, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (key.includes('manzana')) {
    ctx.strokeStyle = '#5e3d20';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(2, -9.8);
    ctx.stroke();
    ctx.fillStyle = '#5aa34e';
    ctx.beginPath();
    ctx.ellipse(-3.2, -7.2, 3.2, 1.6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d44235';
    ctx.strokeStyle = '#3b120e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1.2, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffa89e';
    ctx.beginPath();
    ctx.arc(-2.6, -1.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('plátano')) {
    ctx.fillStyle = '#f2cc4b';
    ctx.strokeStyle = '#54420e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.5, 6.8);
    ctx.quadraticCurveTo(3.5, 7.2, 6.8, -7.8);
    ctx.quadraticCurveTo(0.8, 1.5, -6.5, 6.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('zanahoria')) {
    ctx.strokeStyle = '#4ea346';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-3, -9.5);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -10);
    ctx.moveTo(0, -4);
    ctx.lineTo(3, -9.5);
    ctx.stroke();
    ctx.fillStyle = '#eb8226';
    ctx.strokeStyle = '#4f2607';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4.8, -4);
    ctx.lineTo(4.8, -4);
    ctx.lineTo(0, 9.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('fruta confitada')) {
    ctx.fillStyle = '#e0583c';
    ctx.strokeStyle = '#4d180e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-3.2, 2, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2b838';
    ctx.strokeStyle = '#4d3608';
    ctx.beginPath();
    ctx.arc(3.5, -0.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(-4.5, 0.2, 1.4, 0, Math.PI * 2);
    ctx.arc(2.2, -2.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('pescado')) {
    const body = key.includes('asado') ? '#ba6d34' : key.includes('salado') ? '#9fb4bf' : '#5b9ab5';
    const tail = key.includes('asado') ? '#995324' : key.includes('salado') ? '#8098a6' : '#437991';
    ctx.fillStyle = body;
    ctx.strokeStyle = '#18242b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9.5, 0);
    ctx.quadraticCurveTo(-2, -7.2, 5.2, 0);
    ctx.quadraticCurveTo(-2, 7.2, -9.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(4.2, 0);
    ctx.lineTo(9.8, -5.2);
    ctx.lineTo(9.8, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a1510';
    ctx.beginPath();
    ctx.arc(-5.4, -1.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    if (key.includes('asado')) {
      ctx.strokeStyle = '#5c2c0e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2.5, -3.5);
      ctx.lineTo(-0.5, 3.5);
      ctx.moveTo(1.2, -3);
      ctx.lineTo(3, 3);
      ctx.stroke();
    } else if (key.includes('salado')) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-1, -1.5, 1.2, 0, Math.PI * 2);
      ctx.arc(1.5, 1.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (key.includes('carne')) {
    const cooked = key.includes('ahumada');
    ctx.fillStyle = cooked ? '#7d4429' : '#bd4237';
    ctx.strokeStyle = cooked ? '#241108' : '#36100c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 8.6, 6.4, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cooked ? '#c9885b' : '#eb9991';
    ctx.beginPath();
    ctx.ellipse(-2.5, -1.8, 3.2, 1.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0e6d2';
    ctx.strokeStyle = '#4f221b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(2.5, 1, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('empanada')) {
    ctx.fillStyle = '#db9844';
    ctx.strokeStyle = '#4a2e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 4.5, 9, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fae0a0';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2.2, 1.8]);
    ctx.beginPath();
    ctx.moveTo(-6.8, 3.2);
    ctx.lineTo(6.8, 3.2);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  if (key.includes('cangrejo')) {
    const cooked = key.includes('asado');
    ctx.strokeStyle = cooked ? '#c44222' : '#8c2e20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.lineTo(-10, -2.5);
    ctx.moveTo(-6, 3.5);
    ctx.lineTo(-10, 6);
    ctx.moveTo(6, 1);
    ctx.lineTo(10, -2.5);
    ctx.moveTo(6, 3.5);
    ctx.lineTo(10, 6);
    ctx.stroke();
    ctx.fillStyle = cooked ? '#df5630' : '#cf4e38';
    ctx.strokeStyle = '#3b120b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 7.6, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eb7054';
    ctx.beginPath();
    ctx.arc(-5.6, -5.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.6, -5.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }
  if (key.includes('almeja')) {
    ctx.fillStyle = '#e3d8c3';
    ctx.strokeStyle = '#3b3428';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8.5, 2.2);
    ctx.quadraticCurveTo(-8.5, -7.2, 0, -7.5);
    ctx.quadraticCurveTo(8.5, -7.2, 8.5, 2.2);
    ctx.lineTo(0, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9e917a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 6.5);
    ctx.lineTo(0, -6.5);
    ctx.moveTo(0, 6.5);
    ctx.lineTo(-4.8, -5);
    ctx.moveTo(0, 6.5);
    ctx.lineTo(4.8, -5);
    ctx.stroke();
    return;
  }
  if (key.includes('seta')) {
    ctx.fillStyle = '#e8dec8';
    ctx.strokeStyle = '#362c22';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, -2.8, 1, 5.6, 7.2, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c95a3e';
    ctx.strokeStyle = '#36140c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1.8, 8.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5ead4';
    ctx.beginPath();
    ctx.arc(-3.5, -2.5, 1.4, 0, Math.PI * 2);
    ctx.arc(2.8, -3.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (key.includes('brocheta') || key.includes('pincho')) {
    ctx.strokeStyle = '#6e4b2e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8.5, 8.5);
    ctx.lineTo(8.5, -8.5);
    ctx.stroke();
    const cols = key.includes('pincho')
      ? ['#5b9ab5', '#e3d8c3', '#e06b43']
      : ['#9c422c', '#d99241', '#62a84a'];
    const pts = [
      [-4.2, 4.2],
      [0, 0],
      [4.2, -4.2],
    ];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.strokeStyle = '#24150a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  if (key.includes('sopa de almejas')) {
    drawBowl(ctx, '#7d5634', '#d9ccb0', [
      { x: -3, y: -0.5, r: 1.7, c: '#f2e8d0' },
      { x: 2.8, y: -0.2, r: 1.6, c: '#eb9d3e' },
    ], true);
    return;
  }
  if (key.includes('sopa')) {
    drawBowl(ctx, '#825634', '#c9854a', [
      { x: -2.8, y: -0.4, r: 1.8, c: '#c95a3e' },
      { x: 2.5, y: -0.6, r: 1.5, c: '#f5ead4' },
    ], true);
    return;
  }
  if (key.includes('estofada') || key.includes('guiso picante')) {
    drawBowl(ctx, '#5c3622', key.includes('picante') ? '#cc4d29' : '#c46a35', [
      { x: -3, y: -0.4, r: 1.9, c: '#eb9b34' },
      { x: 2.6, y: -0.4, r: 1.8, c: '#752e18' },
    ], true);
    return;
  }
  if (key.includes('guiso')) {
    drawBowl(ctx, '#4f3622', '#b85b2c', [
      { x: -3, y: -0.4, r: 1.8, c: '#eb9b34' },
      { x: 2.6, y: -0.5, r: 1.7, c: '#e0d0b0' },
    ], true);
    return;
  }
  if (key.includes('ensalada')) {
    drawBowl(ctx, '#825634', '#63b559', [
      { x: -3.5, y: -1.8, r: 2.8, c: '#d44235' },
      { x: 3.4, y: -1.6, r: 2.6, c: '#f0c94a' },
      { x: 0, y: -2.5, r: 2.8, c: '#5fb559' },
    ]);
    return;
  }
  if (key.includes('pan de coco')) {
    ctx.fillStyle = '#d69a56';
    ctx.strokeStyle = '#4a2e10';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 3.2, 8.6, Math.PI, 0);
    ctx.quadraticCurveTo(8.6, 6.2, 0, 6.2);
    ctx.quadraticCurveTo(-8.6, 6.2, -8.6, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f7e2be';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.5, -2.5);
    ctx.lineTo(-2.5, 1.5);
    ctx.moveTo(0.2, -3.5);
    ctx.lineTo(0.8, 1.5);
    ctx.moveTo(3.8, -2.5);
    ctx.lineTo(4.2, 1.2);
    ctx.stroke();
    return;
  }
  if (key.includes('bollo de miel')) {
    ctx.fillStyle = '#d99445';
    ctx.strokeStyle = '#47280a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 1, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7be3e';
    ctx.beginPath();
    ctx.arc(0, -1.5, 5.2, Math.PI, 0);
    ctx.quadraticCurveTo(3, 1.8, 0, 0);
    ctx.quadraticCurveTo(-3, 2, -5.2, -1.5);
    ctx.fill();
    return;
  }
  if (key.includes('pastel')) {
    const glaze = key.includes('miel') ? '#f2b838' : '#a83244';
    const dot = key.includes('miel') ? '#fff0a8' : '#f25c70';
    ctx.fillStyle = '#d69c56';
    ctx.strokeStyle = '#452c10';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8.5, 2.5);
    ctx.lineTo(-6, -3.8);
    ctx.lineTo(6, -3.8);
    ctx.lineTo(8.5, 2.5);
    ctx.quadraticCurveTo(7.5, 7, 0, 7);
    ctx.quadraticCurveTo(-7.5, 7, -8.5, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = glaze;
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 6.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(-2.5, -3.8, 1.4, 0, Math.PI * 2);
    ctx.arc(2.5, -3.2, 1.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // --- FALLBACK ESTILIZADO POR CATEGORÍA (nunca una bolita simple!) ---
  if (category === 'Comida y agua') {
    drawBowl(ctx, '#825634', '#e09a4c');
    return;
  }
  if (category === 'Medicina') {
    drawBottle(ctx, '#68bd84', '#d4ffe3', '#a88154', 'cross');
    return;
  }
  if (category === 'Armaduras') {
    ctx.fillStyle = '#9aa8b8';
    ctx.strokeStyle = '#1f2529';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(7.5, -5);
    ctx.lineTo(7.5, 1.5);
    ctx.quadraticCurveTo(6.5, 6.8, 0, 9);
    ctx.quadraticCurveTo(-6.5, 6.8, -7.5, 1.5);
    ctx.lineTo(-7.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Bundle / crate fallback for misc materials
  ctx.fillStyle = '#b88f5a';
  ctx.strokeStyle = '#362411';
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, -7.5, -5.5, 15, 11.5, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6e4e2a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-2.5, -5.5);
  ctx.lineTo(-2.5, 6);
  ctx.moveTo(2.5, -5.5);
  ctx.lineTo(2.5, 6);
  ctx.stroke();
}
