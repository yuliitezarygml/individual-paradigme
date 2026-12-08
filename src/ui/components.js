// Общие кусочки интерфейса (используются в нескольких видах)
import { h, icon } from './dom.js';
import { isOverdue } from '../functional/filters.js';
import { dueLabel, daysBetween, formatDate } from '../functional/dates.js';
import { splitMatches, hashIndex } from '../functional/text.js';

export const PRIORITY_LABELS = { 1: 'Înaltă', 2: 'Medie', 3: 'Joasă' };
export const TYPE_LABELS = { task: 'Task', bug: 'Bug', feature: 'Feature' };

export const avatar = (user, size = '') =>
  user ? h('span', { class: `avatar ${size}`, style: `--c:${user.color}`, title: user.name }, user.initials) : null;

export const tagChip = (tag, onClick, active = false) =>
  h(onClick ? 'button' : 'span', {
    type: onClick ? 'button' : null,
    class: `chip tag tag-${hashIndex(tag, 6)}${active ? ' active' : ''}`,
    title: onClick ? `Filtrează după #${tag}` : null,
    onclick: onClick ? e => { e.stopPropagation(); onClick(tag); } : null,
  }, `#${tag}`);

export const typeBadge = task => h('span', { class: `type-badge t-${task.type}` }, task.describe());

export const priorityFlag = task =>
  task.priority === 1 ? h('span', { class: 'prio-flag', title: 'Prioritate înaltă' }, icon('flag', 14)) : null;

export function dueChip(task, today) {
  if (!task.dueDate) return null;
  const late = isOverdue(today)(task);
  const done = task.status === 'done';
  const soon = !late && !done && daysBetween(today, task.dueDate) <= 2;
  return h('span', { class: `chip due${late ? ' late' : soon ? ' soon' : ''}${done ? ' done' : ''}`, title: `Termen: ${formatDate(task.dueDate)}` },
    icon('calendar', 13), done ? formatDate(task.dueDate) : dueLabel(task.dueDate, today));
}

export function progressChip(task) {
  const { done, total } = task.progress;
  if (!total) return null;
  return h('span', { class: `chip progress-chip${done === total ? ' complete' : ''}`, title: `Checklist: ${done} din ${total}` },
    icon('check', 13), `${done}/${total}`);
}

export const descIcon = task =>
  task.description ? h('span', { class: 'meta-ico', title: 'Are descriere' }, icon('text', 14)) : null;

// Подсветка найденного текста
export const highlighted = (text, query) =>
  splitMatches(text, query).map(p => (p.match ? h('mark', {}, p.text) : p.text));

export const emptyState = (title, hint) =>
  h('div', { class: 'empty-state' }, h('div', { class: 'empty-title' }, title), hint ? h('div', { class: 'empty-hint' }, hint) : null);
