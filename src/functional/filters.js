// ===== ФУНКЦИОНАЛЬНО: фильтры — функции, возвращающие предикаты (чистые функции) =====
import { allOf } from './core.js';
import { addDays } from './dates.js';

// Поиск по названию, описанию и меткам
export const byText = q => t => {
  if (!q) return true;
  const s = q.toLowerCase();
  return t.title.toLowerCase().includes(s) || t.description.toLowerCase().includes(s) || t.tags.some(tag => tag.includes(s.replace(/^#/, '')));
};
export const byType = type => t => !type || t.type === type;
export const byAssignee = id => t => !id || (id === 'none' ? !t.assigneeId : t.assigneeId === id);
export const byTag = tag => t => !tag || t.tags.includes(tag);
export const byStatus = status => t => t.status === status;

// «Просрочено»: срок прошёл и задача не закрыта. today передаётся параметром => функция остаётся чистой
export const isOverdue = today => t => Boolean(t.dueDate) && t.status !== 'done' && t.dueDate < today;

// Быстрые фильтры по сроку
const DUE_RULES = {
  today: today => t => t.dueDate === today,
  week: today => t => Boolean(t.dueDate) && t.dueDate >= today && t.dueDate <= addDays(today, 7),
  overdue: today => isOverdue(today),
  none: () => t => !t.dueDate,
};
export const DUE_LABELS = { '': 'Toate', today: 'Azi', week: '7 zile', overdue: 'Întârziate', none: 'Fără termen' };
export const byDue = (rule, today) => (DUE_RULES[rule] ?? (() => () => true))(today);

// Собирает все активные фильтры в один предикат
export const buildFilter = ({ text = '', type = '', assignee = '', tag = '', due = '' }, today) =>
  allOf(byText(text), byType(type), byAssignee(assignee), byTag(tag), byDue(due, today));

export const applyFilter = (filters, today) => tasks => tasks.filter(buildFilter(filters, today));
