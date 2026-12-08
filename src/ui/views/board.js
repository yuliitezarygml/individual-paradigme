// Вид «Tablă» — канбан-колонки
import { h, icon } from '../dom.js';
import { STATUSES, STATUS_LABELS } from '../../oop/Task.js';
import { groupByStatus } from '../../functional/grouping.js';
import { avatar, tagChip, typeBadge, priorityFlag, dueChip, progressChip, descIcon, highlighted } from '../components.js';

let limitEditor = null; // колонка, у которой открыт редактор лимита

function card(task, ctx) {
  const board = ctx.board();
  const idx = STATUSES.indexOf(task.status);
  const move = to => e => { e.stopPropagation(); ctx.commit(board.move(task.id, to)); };
  return h('article', {
      class: `card t-${task.type} p-${task.priority}${task.status === 'done' ? ' is-done' : ''}`,
      draggable: true, tabindex: 0,
      ondragstart: e => { e.dataTransfer.setData('text/plain', task.id); e.currentTarget.classList.add('dragging'); },
      ondragend: e => e.currentTarget.classList.remove('dragging'),
      onclick: () => ctx.openEdit(task),
      onkeydown: e => { if (e.key === 'Enter') ctx.openEdit(task); },
    },
    h('div', { class: 'card-top' }, typeBadge(task), priorityFlag(task),
      h('span', { class: 'card-actions' },
        h('button', { class: 'mini', title: 'Mută înapoi', disabled: idx === 0, onclick: move(STATUSES[idx - 1]) }, icon('chevronL', 14)),
        h('button', { class: 'mini', title: 'Mută înainte', disabled: idx === STATUSES.length - 1, onclick: move(STATUSES[idx + 1]) }, icon('chevronR', 14)))),
    h('div', { class: 'card-title' }, highlighted(task.title, ctx.filters().text)),
    task.tags.length ? h('div', { class: 'card-tags' }, task.tags.map(tag => tagChip(tag, ctx.filterTag, ctx.filters().tag === tag))) : null,
    h('div', { class: 'card-meta' },
      dueChip(task, ctx.today()), progressChip(task), descIcon(task),
      h('span', { class: 'spacer' }), avatar(ctx.userById(task.assigneeId), 'sm')));
}

function limitControl(status, ctx, count) {
  const board = ctx.board();
  const limit = board.limits[status];
  if (limitEditor === status) {
    const input = h('input', { type: 'number', min: 0, max: 99, value: limit ?? '', placeholder: '∞', class: 'limit-input',
      onkeydown: e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { limitEditor = null; ctx.render(); } },
      onblur: e => { limitEditor = null; ctx.commit(board.setLimit(status, Number(e.currentTarget.value) || 0), null); } });
    queueMicrotask(() => input.focus());
    return h('span', { class: 'limit-edit' }, 'Limită', input);
  }
  return h('button', { class: `count${board.isOverLimit(status) ? ' over' : ''}`, title: 'Limita WIP: clic pentru a schimba',
    onclick: () => { limitEditor = status; ctx.render(); } }, limit ? `${count} / ${limit}` : String(count));
}

export function boardView(tasks, ctx) {
  const groups = groupByStatus(tasks);
  const board = ctx.board();
  return h('div', { class: 'board' }, STATUSES.map(status => {
    const items = groups[status] ?? [];
    const total = board.tasks.filter(t => t.status === status).length;
    return h('section', {
        class: `column c-${status}${board.isOverLimit(status) ? ' over-limit' : ''}`,
        ondragover: e => { e.preventDefault(); e.currentTarget.classList.add('drop'); },
        ondragleave: e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('drop'); },
        ondrop: e => { e.preventDefault(); e.currentTarget.classList.remove('drop'); ctx.commit(board.move(e.dataTransfer.getData('text/plain'), status)); },
      },
      h('header', { class: 'column-head' },
        h('span', { class: 'dot' }), h('h2', {}, STATUS_LABELS[status]), limitControl(status, ctx, total),
        status === 'done' && total
          ? h('button', { class: 'mini text', title: 'Șterge toate sarcinile finalizate',
              onclick: () => ctx.commit(board.removeWhere(t => t.status === 'done'), `${total} sarcini finalizate șterse`) }, 'Golește')
          : null),
      board.isOverLimit(status) ? h('div', { class: 'limit-warn' }, 'Limita WIP depășită — termină ceva înainte să începi altceva') : null,
      h('div', { class: 'cards' },
        items.length ? items.map(t => card(t, ctx))
          : h('div', { class: 'column-empty' }, ctx.isFiltered() ? 'Nimic după filtre' : board.tasks.length ? 'Trage o sarcină aici' : status === 'todo' ? 'Scrie prima sarcină în câmpul de sus' : '—')));
  }));
}
