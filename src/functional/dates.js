// ===== ФУНКЦИОНАЛЬНО: работа с датами (чистые функции, «сегодня» передаётся параметром) =====
const toUTC = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fromUTC = ms => new Date(ms).toISOString().slice(0, 10);

export const daysBetween = (fromIso, toIso) => Math.round((toUTC(toIso) - toUTC(fromIso)) / 864e5);
export const addDays = (iso, n) => fromUTC(toUTC(iso) + n * 864e5);
// 0 = luni … 6 = duminică
export const weekday = iso => (new Date(toUTC(iso)).getUTCDay() + 6) % 7;
export const msToIso = ms => new Date(ms).toLocaleDateString('sv');

// Серийный номер даты в Excel (дни с 30.12.1899)
export const excelSerial = iso => (toUTC(iso) - Date.UTC(1899, 11, 30)) / 864e5;

export const formatDate = iso => iso.split('-').reverse().join('.');

export const MONTHS = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];
export const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'];

// «azi», «mâine», «în 3 zile», «întârziat 2 zile»
export const dueLabel = (dueDate, today) => {
  if (!dueDate) return '';
  const d = daysBetween(today, dueDate);
  if (d === 0) return 'azi';
  if (d === 1) return 'mâine';
  if (d === -1) return 'întârziat o zi';
  return d > 0 ? `în ${d} zile` : `întârziat ${-d} zile`;
};

// Сетка календаря: 6 недель × 7 дней, начиная с понедельника
export const monthGrid = (year, month) => {
  const first = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const start = addDays(first, -weekday(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};

// Последние n дней, включая сегодня: ['…', today]
export const lastDays = (today, n) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
