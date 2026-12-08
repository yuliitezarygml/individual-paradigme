// ===== ФУНКЦИОНАЛЬНО: работа с текстом =====

// Делит текст на куски для подсветки найденного: [{ text, match }]
export const splitMatches = (text, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return [{ text, match: false }];
  const at = text.toLowerCase().indexOf(q);
  if (at < 0) return [{ text, match: false }];
  return [
    { text: text.slice(0, at), match: false },
    { text: text.slice(at, at + q.length), match: true },
    ...splitMatches(text.slice(at + q.length), query), // рекурсия: ищем следующие совпадения
  ].filter(part => part.text);
};

// Стабильный цвет метки: одна и та же метка всегда одного цвета
export const hashIndex = (str, n) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % n;

// «Ion Popescu» → «ion», убираем диакритику: «Ștefan» → «stefan»
export const normalize = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
