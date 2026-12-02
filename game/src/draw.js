// Every pixel of Sunpatch Garden: the beds, the crops at each stage, the
// market sidebar, the season calendar and the end-of-season screen. All art
// is drawn with canvas paths — no image files, no network.
import { CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, SEASON, TOOLS, TOOL_ORDER, WEATHERS } from './crops.js';
import { gardenStats, isRipe, plotLabel } from './garden.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Layout: header, calendar strip, sidebar, beds, status bar.
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 56 },
  calendar: { x: 0, y: 56, w: 1280, h: 34 },
  sidebar: { x: 0, y: 90, w: 248, h: 560 },
  garden: { x: 264, y: 104, w: 1000, h: 520 },
  status: { x: 0, y: 650, w: 1280, h: 70 },
};

const PLOT_GAP = 16;
export const PLOT_W = (LAYOUT.garden.w - PLOT_GAP * (GRID_COLS - 1)) / GRID_COLS;
export const PLOT_H = (LAYOUT.garden.h - PLOT_GAP * (GRID_ROWS - 1)) / GRID_ROWS;

export function plotRect(col, row) {
  return {
    x: LAYOUT.garden.x + col * (PLOT_W + PLOT_GAP),
    y: LAYOUT.garden.y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function toolButtonRect(index) {
  return { x: 14, y: 128 + index * 46, w: 220, h: 40 };
}

export function seedRowRect(index) {
  return { x: 14, y: 402 + index * 26, w: 220, h: 24 };
}

export const SELL_BUTTON = { x: 14, y: 556, w: 106, h: 36 };
export const END_DAY_BUTTON = { x: 128, y: 556, w: 106, h: 36 };
export const RESTART_BUTTON = { x: 540, y: 520, w: 200, h: 48 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** A leaf: a small ellipse rotated around a stem point. */
function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at its growth stage, centred at (cx, baseY). */
function drawCrop(ctx, crop, stage, ripe, t) {
  const maxStage = crop.growDays;
  const frac = Math.min(1, stage / maxStage);
  const h = 18 + frac * 58;
  const sway = Math.sin(t / 500 + stage) * 2 * frac;
  const cx = 0;
  const baseY = 0;
  ctx.save();
  ctx.translate(sway, 0);
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx, baseY - h);
  ctx.stroke();
  if (stage === 0) {
    leaf(ctx, cx - 4, baseY - 8, -0.7, 16, crop.sprout);
    leaf(ctx, cx + 4, baseY - 8, 0.7, 16, crop.sprout);
  } else {
    leaf(ctx, cx - 6, baseY - h * 0.45, -0.9, 22 + frac * 10, crop.leaf);
    leaf(ctx, cx + 6, baseY - h * 0.55, 0.9, 22 + frac * 10, crop.leaf);
    leaf(ctx, cx - 5, baseY - h * 0.75, -0.5, 18 + frac * 8, crop.leaf);
    leaf(ctx, cx + 5, baseY - h * 0.8, 0.5, 18 + frac * 8, crop.leaf);
  }
  if (ripe) drawFruit(ctx, crop, cx, baseY - h * 0.55);
  else if (stage >= Math.ceil(maxStage / 2)) drawFruit(ctx, crop, cx, baseY - h * 0.5, true);
  ctx.restore();
}

/** The fruit (or root, or ear) a crop shows when it is growing or ripe. */
function drawFruit(ctx, crop, x, y, small = false) {
  const s = small ? 0.55 : 1;
  ctx.fillStyle = crop.fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  if (crop.fruitShape === 'berry') {
    for (const [dx, dy] of [[-9, 2], [9, 2], [0, -8]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (crop.fruitShape === 'root') {
    ctx.beginPath();
    ctx.ellipse(x, y + 16 * s, 9 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (crop.fruitShape === 'pepper') {
    for (const dx of [-8, 8]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + 4 * s, 5 * s, 11 * s, dx > 0 ? 0.35 : -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (crop.fruitShape === 'corn') {
    ctx.beginPath();
    ctx.ellipse(x, y, 8 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e0a92e';
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y - 8 * s);
    ctx.lineTo(x - 5 * s, y + 8 * s);
    ctx.moveTo(x + 5 * s, y - 8 * s);
    ctx.lineTo(x + 5 * s, y + 8 * s);
    ctx.stroke();
  } else {
    // squash: a fat round fruit resting low on the plant.
    ctx.beginPath();
    ctx.ellipse(x, y + 12 * s, 14 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c47a00';
    ctx.beginPath();
    ctx.moveTo(x, y + 2 * s);
    ctx.lineTo(x, y + 22 * s);
    ctx.stroke();
  }
}

/** The little tool glyph drawn on a sidebar button and by the cursor. */
function drawToolGlyph(ctx, toolId, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (toolId === 'trowel') {
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(6, -6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.lineTo(10, -2);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'seeds') {
    for (const [dx, dy] of [[-6, -4], [5, -6], [0, 5]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.5, 5, dx, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolId === 'can') {
    ctx.beginPath();
    ctx.rect(-9, -5, 14, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, -2);
    ctx.lineTo(11, -7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-13, -3);
    ctx.stroke();
    ctx.fillStyle = '#7ec8f0';
    for (const [dx, dy] of [[12, -2], [14, 2], [10, 4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolId === 'hand') {
    ctx.beginPath();
    ctx.arc(0, -2, 6, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(-6, 4);
    ctx.moveTo(-2, -2);
    ctx.lineTo(-2, 6);
    ctx.moveTo(2, -2);
    ctx.lineTo(2, 6);
    ctx.moveTo(6, -2);
    ctx.lineTo(6, 4);
    ctx.stroke();
  } else {
    // net: a hoop on a stick.
    ctx.beginPath();
    ctx.arc(2, -4, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, 2);
    ctx.lineTo(-9, 9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(8, -4);
    ctx.moveTo(2, -10);
    ctx.lineTo(2, 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlot(ctx, garden, col, row, hovered, t) {
  const plot = garden.plots[row * GRID_COLS + col];
  const r = plotRect(col, row);
  const isHover = hovered && hovered.col === col && hovered.row === row;
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  if (!plot.tilled) {
    ctx.fillStyle = isHover ? '#8fce62' : '#79b84a';
    ctx.fill();
    // Tufts of wild grass.
    ctx.strokeStyle = '#5da53a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const gx = r.x + 24 + i * 30 + ((i * 37) % 13);
      const gy = r.y + 30 + ((i * 53) % 90);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 12);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 4, gy - 13);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = plot.moist > 0 ? '#6b4a2c' : '#8a6a44';
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = plot.moist > 0 ? '#54371f' : '#75573a';
    ctx.lineWidth = 3;
    for (let i = 1; i < 4; i += 1) {
      const fy = r.y + (r.h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.w - 12, fy);
      ctx.stroke();
    }
    if (plot.moist > 0) {
      // Water droplets glistening on damp soil.
      ctx.fillStyle = '#8fd0ff';
      for (const [dx, dy] of [[0.2, 0.2], [0.7, 0.75], [0.45, 0.85]]) {
        ctx.beginPath();
        ctx.arc(r.x + r.w * dx, r.y + r.h * dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    const ripe = isRipe(plot);
    if (ripe) {
      // A golden glow says "pick me".
      const pulse = 0.25 + 0.12 * Math.sin(t / 300);
      ctx.fillStyle = `rgba(255, 214, 74, ${pulse})`;
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h - 34);
    drawCrop(ctx, crop, plot.stage, ripe, t);
    ctx.restore();
    text(ctx, crop.name, r.x + r.w / 2, r.y + 18, 13, '#fff', 'center', 'bold');
    text(
      ctx,
      ripe ? 'RIPE!' : `Day ${plot.stage + 1}/${crop.growDays}`,
      r.x + r.w / 2,
      r.y + r.h - 12,
      12,
      ripe ? '#ffd64a' : '#ffe9c4',
      'center',
      'bold',
    );
  }
  if (plot.pest) {
    // Aphids: three dark dots and a warning badge.
    ctx.fillStyle = '#222';
    for (const [dx, dy] of [[-14, -8], [0, 4], [14, -6]]) {
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + dx, r.y + r.h / 2 + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e33';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 16, r.y + 16, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', r.x + r.w - 16, r.y + 17, 15, '#fff', 'center', 'bold');
  }
  if (isHover) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
    const label = plotLabel(plot);
    const lw = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(20, 30, 16, 0.88)';
    roundRect(ctx, Math.min(r.x, VIEW_W - lw - 8), r.y - 26, lw, 20, 8);
    ctx.fill();
    text(ctx, label, Math.min(r.x, VIEW_W - lw - 8) + 9, r.y - 15, 12, '#fff');
  }
  ctx.restore();
}

function drawHeader(ctx, garden) {
  ctx.fillStyle = '#2c5d1e';
  ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = '#ffd64a';
  ctx.beginPath();
  ctx.arc(34, 28, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(30, 24, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Sunpatch Garden', 58, 30, 26, '#fff', 'left', 'bold');
  text(ctx, `${SEASON.name}  •  Day ${Math.min(garden.day, SEASON.length)} of ${SEASON.length}`, 330, 30, 17, '#d8f0c0');
  const weather = WEATHERS[garden.weather];
  text(ctx, weather.name, 560, 30, 17, '#fff', 'left', 'bold');
  text(ctx, weather.blurb, 640, 30, 13, '#cfe8b8');
  text(ctx, `🪙 ${garden.coins} coins`, 1010, 30, 19, '#ffd64a', 'left', 'bold');
  const goalText = `Goal ${garden.earned}/${SEASON.goal}c`;
  text(ctx, goalText, 1140, 30, 15, garden.earned >= SEASON.goal ? '#8dff8d' : '#fff');
  // Goal progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 1136, 42, 128, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd64a';
  roundRect(ctx, 1136, 42, 128 * Math.min(1, garden.earned / SEASON.goal), 7, 3);
  ctx.fill();
}

function drawCalendar(ctx, garden) {
  ctx.fillStyle = '#f3e5c0';
  ctx.fillRect(0, 56, VIEW_W, 34);
  text(ctx, 'Season calendar', 16, 73, 13, '#6b4a2c', 'left', 'bold');
  const cellW = 30;
  const gap = 6;
  const startX = 150;
  for (let day = 1; day <= SEASON.length; day += 1) {
    const x = startX + (day - 1) * (cellW + gap);
    const isToday = day === garden.day;
    const isPast = day < garden.day;
    ctx.fillStyle = isToday ? '#2c5d1e' : isPast ? '#c9b98a' : '#fffdf4';
    roundRect(ctx, x, 62, cellW, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#a08a5a';
    ctx.lineWidth = 1;
    roundRect(ctx, x, 62, cellW, 22, 6);
    ctx.stroke();
    text(ctx, String(day), x + cellW / 2, 74, 13, isToday ? '#fff' : '#5a4326', 'center', isToday ? 'bold' : 'normal');
    if (isPast) {
      ctx.strokeStyle = '#2c5d1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, 73);
      ctx.lineTo(x + 14, 78);
      ctx.lineTo(x + 22, 67);
      ctx.stroke();
    }
  }
  text(ctx, garden.day > SEASON.length ? 'Season done!' : `${SEASON.length - garden.day} days left to reach ${SEASON.goal} coins`, 700, 73, 13, '#6b4a2c');
}

function drawSidebar(ctx, garden) {
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(0, 90, 248, 560);
  ctx.fillStyle = '#d9c69a';
  ctx.fillRect(246, 90, 2, 560);
  text(ctx, 'TOOLS  (keys 1–5)', 14, 108, 13, '#6b4a2c', 'left', 'bold');
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const tool = TOOLS[TOOL_ORDER[i]];
    const r = toolButtonRect(i);
    const active = garden.tool === tool.id;
    ctx.fillStyle = active ? '#2c5d1e' : '#fffdf4';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd64a' : '#c9b98a';
    ctx.lineWidth = active ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    drawToolGlyph(ctx, tool.id, r.x + 22, r.y + 20, 1, active ? '#ffd64a' : '#4a6b2e');
    text(ctx, `${tool.key}  ${tool.name}`, r.x + 42, r.y + 21, 15, active ? '#fff' : '#3a2c14', 'left', active ? 'bold' : 'normal');
  }
  const activeTool = TOOLS[garden.tool];
  text(ctx, activeTool.hint, 14, 372, 12, '#6b4a2c');
  text(ctx, 'SEEDS  (Q cycles, click to buy)', 14, 396, 13, '#6b4a2c', 'left', 'bold');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const crop = CROPS[CROP_ORDER[i]];
    const r = seedRowRect(i);
    const chosen = garden.seedPick === crop.id;
    if (chosen) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 6);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 8, r.y + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 20, r.y + 13, 13, '#3a2c14', 'left', chosen ? 'bold' : 'normal');
    text(ctx, `x${garden.seeds[crop.id]}`, r.x + 118, r.y + 13, 13, '#3a2c14', 'left', 'bold');
    text(ctx, `${crop.seedCost}c / ${crop.sellPrice}c / ${crop.growDays}d`, r.x + 146, r.y + 13, 11, '#7a6a45');
  }
  const stats = gardenStats(garden);
  text(ctx, `Basket: ${stats.basketCount} crop${stats.basketCount === 1 ? '' : 's'}  •  Harvested: ${garden.harvested}`, 14, 546, 13, '#3a2c14', 'left', 'bold');
  ctx.fillStyle = '#e07840';
  roundRect(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
  ctx.fill();
  text(ctx, 'Sell all (S)', SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 19, 14, '#fff', 'center', 'bold');
  ctx.fillStyle = '#2c5d1e';
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 8);
  ctx.fill();
  text(ctx, 'End Day (N)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 19, 14, '#fff', 'center', 'bold');
  text(ctx, 'Ripe crops glow gold. Aphids (!) stall growth.', 14, 616, 12, '#6b4a2c');
  text(ctx, 'Rain waters every bed. Dry crops stall.', 14, 634, 12, '#6b4a2c');
}

function drawGardenGround(ctx, garden, hovered, t) {
  // Lawn with a fence around the beds.
  ctx.fillStyle = '#a8d97a';
  ctx.fillRect(LAYOUT.garden.x - 12, LAYOUT.garden.y - 12, LAYOUT.garden.w + 24, LAYOUT.garden.h + 24);
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 6;
  roundRect(ctx, LAYOUT.garden.x - 12, LAYOUT.garden.y - 12, LAYOUT.garden.w + 24, LAYOUT.garden.h + 24, 14);
  ctx.stroke();
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      drawPlot(ctx, garden, col, row, hovered, t);
    }
  }
}

function drawStatus(ctx, garden) {
  ctx.fillStyle = '#2c5d1e';
  ctx.fillRect(0, 650, VIEW_W, 70);
  const stats = gardenStats(garden);
  text(ctx, garden.message, 16, 672, 15, '#fff');
  text(
    ctx,
    `Beds tilled ${stats.tilled}/12  •  Growing ${stats.growing}  •  Ripe ${stats.ripe}  •  Aphids ${stats.pests}  •  Sold ${garden.sold}`,
    16,
    698,
    13,
    '#cfe8b8',
  );
  text(ctx, 'Click a bed to use the tool in hand.  N ends the day.  R restarts the season.', 700, 698, 13, '#cfe8b8');
}

function drawEndScreen(ctx, garden) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffdf4';
  roundRect(ctx, 340, 110, 600, 460, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd64a';
  ctx.lineWidth = 4;
  roundRect(ctx, 340, 110, 600, 460, 18);
  ctx.stroke();
  text(ctx, `${SEASON.name} is over!`, 640, 160, 34, '#2c5d1e', 'center', 'bold');
  const grade = garden.grade ?? 'D';
  ctx.fillStyle = grade === 'S' ? '#ffb300' : '#2c5d1e';
  ctx.beginPath();
  ctx.arc(640, 250, 52, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, grade, 640, 252, 56, '#fff', 'center', 'bold');
  text(ctx, grade === 'S' ? 'A legendary harvest!' : grade === 'A' ? 'Goal smashed — a fine season!' : grade === 'B' ? 'A solid season.' : 'The garden will do better next season.', 640, 320, 17, '#3a2c14', 'center');
  const stats = gardenStats(garden);
  const lines = [
    `Coins earned at market: ${garden.earned} (goal ${SEASON.goal})`,
    `Crops harvested: ${garden.harvested}`,
    `Crops sold: ${garden.sold}`,
    `Coins in pocket: ${garden.coins}`,
    `Beds tilled: ${stats.tilled} of 12`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 360 + i * 28, 16, '#3a2c14', 'center'));
  ctx.fillStyle = '#2c5d1e';
  roundRect(ctx, RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h, 10);
  ctx.fill();
  text(ctx, 'Play again (R)', RESTART_BUTTON.x + RESTART_BUTTON.w / 2, RESTART_BUTTON.y + 25, 18, '#fff', 'center', 'bold');
}

/** Paint the whole game. `ui` carries hover state and the pointer position. */
export function drawGame(ctx, garden, ui, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#cfe8a8';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(ctx, garden);
  drawCalendar(ctx, garden);
  drawSidebar(ctx, garden);
  drawGardenGround(ctx, garden, ui.hover, t);
  drawStatus(ctx, garden);
  if (garden.screen === 'end') drawEndScreen(ctx, garden);
  // The tool in hand follows the pointer, so the watering can is visibly held.
  if (ui.mouse && garden.screen === 'play') {
    const { x, y } = ui.mouse;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, x + 14, y + 10, 118, 24, 8);
    ctx.fill();
    drawToolGlyph(ctx, garden.tool, x + 28, y + 22, 0.9, '#2c5d1e');
    text(ctx, TOOLS[garden.tool].name, x + 44, y + 23, 13, '#2c5d1e', 'left', 'bold');
  }
}
