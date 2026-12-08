// ===== ФУНКЦИОНАЛЬНО: базовые инструменты =====
// pipe(f, g, h)(x) === h(g(f(x)))
export const pipe = (...fns) => x => fns.reduce((acc, fn) => fn(acc), x);
// Объединяет предикаты через «И»
export const allOf = (...preds) => x => preds.every(p => p(x));
