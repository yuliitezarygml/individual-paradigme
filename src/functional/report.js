// ===== ФУНКЦИОНАЛЬНО: превращает задачи в данные отчёта (без DOM, без мутаций) =====
import { STATUSES, STATUS_LABELS } from '../oop/Task.js';
import { pipe } from './core.js';
import { isOverdue } from './filters.js';
import { countBy, totalWeight, workloadByUser } from './stats.js';
import { daysBetween } from './dates.js';

export const TYPE_LABELS = { task: 'Task', bug: 'Bug', feature: 'Feature' };
export const PRIORITY_LABELS = { 1: 'Înaltă', 2: 'Medie', 3: 'Joasă' };

// Сортировка для отчёта: по статусу, затем по приоритету (копия массива)
const statusOrder = t => STATUSES.indexOf(t.status);
const sortForReport = tasks => [...tasks].sort((a, b) => statusOrder(a) - statusOrder(b) || a.priority - b.priority);

const details = t => [
  t.type === 'bug' ? `severitate: ${t.severity}` : t.type === 'feature' ? `${t.estimate} story points` : '',
  t.progress.total ? `checklist ${t.progress.done}/${t.progress.total}` : '',
].filter(Boolean).join(' · ');

const toRow = (users, today) => (t, i) => ({
  nr: i + 1,
  title: t.title,
  type: TYPE_LABELS[t.type],
  status: t.status,
  statusLabel: STATUS_LABELS[t.status],
  priority: t.priority,
  priorityLabel: PRIORITY_LABELS[t.priority],
  assignee: users.find(u => u.id === t.assigneeId)?.name ?? '—',
  dueDate: t.dueDate,
  daysLeft: t.dueDate && t.status !== 'done' ? daysBetween(today, t.dueDate) : null,
  overdue: isOverdue(today)(t),
  points: t.weight,
  details: details(t),
  tags: t.tags.map(tag => `#${tag}`).join(' '),
});

export const buildReport = (tasks, users, today) => {
  const byStatus = countBy(t => t.status)(tasks);
  const byType = countBy(t => t.type)(tasks);
  const load = workloadByUser(tasks);
  const done = byStatus.done ?? 0;
  return {
    today,
    rows: pipe(sortForReport, list => list.map(toRow(users, today)))(tasks),
    kpi: {
      total: tasks.length,
      done,
      rate: tasks.length ? done / tasks.length : 0,
      overdue: tasks.filter(isOverdue(today)).length,
      points: totalWeight(tasks),
    },
    byStatus: STATUSES.map(s => [STATUS_LABELS[s], byStatus[s] ?? 0]),
    byType: Object.keys(TYPE_LABELS).map(k => [TYPE_LABELS[k], byType[k] ?? 0]),
    byUser: users.map(u => {
      const own = tasks.filter(t => t.assigneeId === u.id);
      return [u.name, own.length, own.filter(t => t.status === 'done').length, load[u.id] ?? 0];
    }),
  };
};
