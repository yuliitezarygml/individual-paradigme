// ===== ФУНКЦИОНАЛЬНО: undo / redo на неизменяемых значениях =====
// История — обычный объект { past, present, future }. Все функции чистые.
export const createHistory = present => ({ past: [], present, future: [] });

export const push = (h, next) =>
  next === h.present ? h : { past: [...h.past, h.present].slice(-50), present: next, future: [] };

export const undo = h =>
  h.past.length === 0 ? h : { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] };

export const redo = h =>
  h.future.length === 0 ? h : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };

export const canUndo = h => h.past.length > 0;
export const canRedo = h => h.future.length > 0;
