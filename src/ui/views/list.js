// Вид «Listă» — таблица всех задач
import { h } from '../dom.js';
import { STATUSES, STATUS_LABELS } from '../../oop/Task.js';
import { avatar, tagChip, typeBadge, dueChip, progressChip, highlighted, emptyState, PRIORITY_LABELS } from '../components.js';

export function listView(tasks, ctx) {
  if (!tasks.length) return emptyState('Nicio sarcină', ctx.isFiltered() ? 'Schimbă sau curăță filtrele.' : 'Adaugă prima sarcină mai sus.');
  const board = ctx.board();
  const row = task => h('tr', { class: task.status === 'done' ? 'is-done' : '', onclick: () => ctx.openEdit(task) },
    h('td', { class: 'col-title' },
      h('div', { class: 'cell-title' }, highlighted(task.title, ctx.filters().text)),
      task.tags.length ? h('div', { class: 'card-tags' }, task.tags.map(tag => tagChip(tag, ctx.filterTag))) : null),
    h('td', {}, typeBadge(task)),
    h('td', { onclick: e => e.stopPropagation() },
      h('select', { class: `status-select s-${task.status}`, 'aria-label': 'Status',
        onchange: e => ctx.commit(board.move(task.id, e.currentTarget.value)) },
        STATUSES.map(st => h('option', { value: st, selected: st === task.status }, STATUS_LABELS[st])))),
    h('td', {}, h('span', { class: `prio-text p-${task.priority}` }, PRIORITY_LABELS[task.priority])),
    h('td', {}, ctx.userById(task.assigneeId)
      ? h('span', { class: 'who' }, avatar(ctx.userById(task.assigneeId), 'sm'), h('span', { class: 'who-name' }, ctx.userById(task.assigneeId).name))
      : h('span', { class: 'muted' }, '—')),
    h('td', {}, dueChip(task, ctx.today()) ?? h('span', { class: 'muted' }, '—')),
    h('td', {}, progressChip(task) ?? h('span', { class: 'muted' }, '—')));
  return h('div', { class: 'table-wrap' },
    h('table', { class: 'task-table' },
      h('thead', {}, h('tr', {}, ['Sarcină', 'Tip', 'Status', 'Prioritate', 'Responsabil', 'Termen', 'Checklist'].map(t => h('th', {}, t)))),
      h('tbody', {}, tasks.map(row))));
}
