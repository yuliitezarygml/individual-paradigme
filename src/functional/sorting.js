// ===== ФУНКЦИОНАЛЬНО: сортировка без изменения исходного массива =====
const byDueAsc = (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
const comparators = {
  priority: (a, b) => a.priority - b.priority || byDueAsc(a, b),
  due: (a, b) => byDueAsc(a, b) || a.priority - b.priority,
  newest: (a, b) => b.createdAt - a.createdAt,
  title: (a, b) => a.title.localeCompare(b.title, 'ro'),
  weight: (a, b) => b.weight - a.weight,
};

export const SORT_LABELS = { priority: 'Prioritate', due: 'Termen', newest: 'Cele mai noi', title: 'Alfabetic', weight: 'Puncte' };

// [...tasks] — копия, оригинал остаётся нетронутым
export const sortBy = key => tasks => [...tasks].sort(comparators[key] ?? comparators.priority);
export const SORT_KEYS = Object.keys(comparators);
