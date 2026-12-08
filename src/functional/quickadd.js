// ===== ФУНКЦИОНАЛЬНО: быстрый ввод одной строкой =====
// «Repară login #ui @maria !1 ^mâine bug:» → { title, tags, assigneeId, priority, dueDate, type }
// Строка разбивается на слова, каждое слово проходит через функции-распознаватели (reduce).
import { addDays, weekday } from './dates.js';
import { normalize } from './text.js';

const PRIORITIES = { 1: 1, 2: 2, 3: 3, inalta: 1, mare: 1, medie: 2, joasa: 3, mica: 3 };
const DAYS = ['luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata', 'duminica'];

// Срок: ^azi ^maine ^+3 ^vineri ^2026-12-20
export const parseDue = (word, today) => {
  const w = normalize(word);
  if (w === 'azi') return today;
  if (w === 'maine') return addDays(today, 1);
  if (/^\+\d{1,3}$/.test(w)) return addDays(today, Number(w.slice(1)));
  if (/^\d{4}-\d{2}-\d{2}$/.test(w)) return w;
  const d = DAYS.indexOf(w);
  if (d >= 0) return addDays(today, ((d - weekday(today) + 7) % 7) || 7); // ближайший такой день
  return null;
};

const findUser = (name, users) => {
  const n = normalize(name);
  return users.find(u => normalize(u.name).split(' ').some(part => part.startsWith(n)));
};

// Один шаг разбора: (накопленный результат, слово) → новый результат
const step = (users, today) => (acc, word) => {
  if (/^#\S+/.test(word)) return { ...acc, tags: [...acc.tags, word.slice(1)] };
  if (/^@\S+/.test(word)) {
    const user = findUser(word.slice(1), users);
    if (user) return { ...acc, assigneeId: user.id, assigneeName: user.name };
  }
  if (/^!\S+/.test(word)) {
    const p = PRIORITIES[normalize(word.slice(1))];
    if (p) return { ...acc, priority: p };
  }
  if (/^\^\S+/.test(word)) {
    const due = parseDue(word.slice(1), today);
    if (due) return { ...acc, dueDate: due };
  }
  if (/^(bug|feature|task):$/i.test(word)) return { ...acc, type: word.slice(0, -1).toLowerCase() };
  return { ...acc, words: [...acc.words, word] };
};

export const parseQuickAdd = (text, users, today) => {
  const { words, ...rest } = text.trim().split(/\s+/).filter(Boolean)
    .reduce(step(users, today), { words: [], tags: [] });
  return { ...rest, title: words.join(' ') };
};

// Найдены ли в строке специальные токены (для подсказки под полем)
export const hasTokens = parsed =>
  parsed.tags.length > 0 || 'assigneeId' in parsed || 'priority' in parsed || 'dueDate' in parsed || 'type' in parsed;
