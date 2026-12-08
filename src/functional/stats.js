// ===== ФУНКЦИОНАЛЬНО: статистика (map / filter / reduce) =====
import { isOverdue } from './filters.js';
import { lastDays, msToIso } from './dates.js';

export const countBy = keyFn => tasks =>
  tasks.reduce((acc, t) => ({ ...acc, [keyFn(t)]: (acc[keyFn(t)] ?? 0) + 1 }), {});

export const totalWeight = tasks => tasks.reduce((sum, t) => sum + t.weight, 0);

export const completionRate = tasks =>
  tasks.length === 0 ? 0 : Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100);

export const workloadByUser = tasks =>
  tasks
    .filter(t => t.assigneeId && t.status !== 'done')
    .reduce((acc, t) => ({ ...acc, [t.assigneeId]: (acc[t.assigneeId] ?? 0) + t.weight }), {});

export const overdueCount = (tasks, today) => tasks.filter(isOverdue(today)).length;

// Сколько задач завершено в каждый из последних n дней: [[iso, count], …]
export const completedPerDay = (tasks, today, n = 14) => {
  const counts = countBy(t => msToIso(t.completedAt))(tasks.filter(t => t.completedAt));
  return lastDays(today, n).map(day => [day, counts[day] ?? 0]);
};

// Среднее время от создания до завершения, в днях (null — если нет завершённых)
export const avgCycleDays = tasks => {
  const done = tasks.filter(t => t.completedAt);
  return done.length ? done.reduce((s, t) => s + (t.completedAt - t.createdAt), 0) / done.length / 864e5 : null;
};

// Метки по популярности: [[tag, count], …]
export const tagCounts = tasks =>
  Object.entries(countBy(tag => tag)(tasks.flatMap(t => t.tags))).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

export const allTags = tasks => tagCounts(tasks).map(([tag]) => tag);

export const summary = tasks => ({
  total: tasks.length,
  byStatus: countBy(t => t.status)(tasks),
  byType: countBy(t => t.type)(tasks),
  weight: totalWeight(tasks),
  rate: completionRate(tasks),
});
