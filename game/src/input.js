// Mouse and keyboard for Sunpatch Garden: clicks on beds, tools, seeds and
// buttons, plus the keyboard shortcuts. Every action funnels through the
// garden rules, so a click and a keypress can never disagree.
import { CROP_ORDER, TOOLS, TOOL_ORDER } from './crops.js';
import { buySeed, cycleSeed, endDay, newGarden, sellBasket, useTool } from './garden.js';
import { END_DAY_BUTTON, RESTART_BUTTON, plotRect, seedRowRect, toolButtonRect } from './draw.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function hoveredPlot(x, y) {
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const r = plotRect(col, row);
      if (inside(x, y, r)) return { col, row };
    }
  }
  return null;
}

/** Which sidebar control, if any, sits under the pointer. */
function hitControl(x, y) {
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    if (inside(x, y, toolButtonRect(i))) return { kind: 'tool', tool: TOOL_ORDER[i] };
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(x, y, seedRowRect(i))) return { kind: 'seed', crop: CROP_ORDER[i] };
  }
  if (inside(x, y, { x: 14, y: 556, w: 106, h: 36 })) return { kind: 'sell' };
  if (inside(x, y, END_DAY_BUTTON)) return { kind: 'endday' };
  return null;
}

export function makeInput(garden, hooks) {
  const ui = { hover: null, mouse: null };
  let current = garden;

  function refreshHover(x, y) {
    ui.hover = hoveredPlot(x, y);
    if (ui.hover) {
      current.cursor = { col: ui.hover.col, row: ui.hover.row };
    }
  }

  /** Handle a click at logical (view) coordinates. */
  function click(x, y) {
    if (current.screen === 'end') {
      if (inside(x, y, RESTART_BUTTON)) {
        current = newGarden(current.seed);
        hooks.onRestart(current);
      }
      return;
    }
    const control = hitControl(x, y);
    if (control) {
      if (control.kind === 'tool') {
        current.tool = control.tool;
        current.message = `${TOOLS[control.tool].name} in hand. ${TOOLS[control.tool].hint}.`;
        hooks.onAction('tool');
      } else if (control.kind === 'seed') {
        if (current.seedPick === control.crop) buySeed(current, control.crop);
        else {
          current.seedPick = control.crop;
          current.tool = 'seeds';
          current.message = `${TOOLS.seeds.name} in hand — ${control.crop} chosen. Click a tilled bed to plant.`;
        }
        hooks.onAction('seed');
      } else if (control.kind === 'sell') {
        sellBasket(current);
        hooks.onAction('sell');
      } else if (control.kind === 'endday') {
        endDay(current);
        hooks.onAction('endday');
      }
      return;
    }
    const plot = hoveredPlot(x, y);
    if (plot && useTool(current, plot.col, plot.row)) hooks.onAction('use');
  }

  /** Handle a keypress. Returns true when the key did something. */
  function key(keyName) {
    const k = keyName.toLowerCase();
    if (current.screen === 'end') {
      if (k === 'r') {
        current = newGarden(current.seed);
        hooks.onRestart(current);
        return true;
      }
      return false;
    }
    const toolByKey = TOOL_ORDER.find((id) => TOOLS[id].key === k);
    if (toolByKey) {
      current.tool = toolByKey;
      current.message = `${TOOLS[toolByKey].name} in hand. ${TOOLS[toolByKey].hint}.`;
      hooks.onAction('tool');
      return true;
    }
    if (k === 'q') { cycleSeed(current, 1); hooks.onAction('seed'); return true; }
    if (k === 's') { sellBasket(current); hooks.onAction('sell'); return true; }
    if (k === 'n' || k === 'enter') { endDay(current); hooks.onAction('endday'); return true; }
    if (k === 'r') {
      current = newGarden(current.seed);
      hooks.onRestart(current);
      return true;
    }
    const moves = {
      arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
      w: [0, -1], a: [-1, 0], d: [1, 0],
    };
    const move = moves[k];
    if (move) {
      current.cursor.col = Math.max(0, Math.min(3, current.cursor.col + move[0]));
      current.cursor.row = Math.max(0, Math.min(2, current.cursor.row + move[1]));
      ui.hover = { ...current.cursor };
      return true;
    }
    if (k === ' ' || k === 'spacebar') {
      if (useTool(current, current.cursor.col, current.cursor.row)) hooks.onAction('use');
      return true;
    }
    return false;
  }

  return {
    ui,
    get garden() {
      return current;
    },
    setGarden(next) {
      current = next;
    },
    click,
    key,
    refreshHover,
  };
}
