// Вид «Calendar» — задачи по сроку; перетаскивание меняет срок
import { h, icon } from '../dom.js';
import { monthGrid, MONTHS, WEEKDAYS, formatDate, dueLabel } from '../../functional/dates.js';
import { groupBy } from '../../functional/grouping.js';
import { isOverdue } from '../../functional/filters.js';

let cursor = null; // { year, month } — какой месяц показан

export function calendarView(tasks, ctx) {
  const today = ctx.today();
  cursor ??= { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 };
  const go = delta => () => {
    const m = cursor.month + delta;
    cursor = { year: cursor.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    ctx.render();
  };
  const byDay = groupBy(t => t.dueDate)(tasks.filter(t => t.dueDate));
  const noDate = tasks.filter(t => !t.dueDate).length;
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;

  const chip = task => h('button', {
      class: `cal-chip t-${task.type}${task.status === 'done' ? ' is-done' : ''}${isOverdue(today)(task) ? ' late' : ''}`,
      draggable: true, title: task.title,
      ondragstart: e => e.dataTransfer.setData('text/plain', task.id),
      onclick: () => ctx.openEdit(task),
    }, task.title);

  const cell = iso => h('div', {
      class: `cal-cell${iso.startsWith(monthKey) ? '' : ' other'}${iso === today ? ' today' : ''}`,
      ondragover: e => { e.preventDefault(); e.currentTarget.classList.add('drop'); },
      ondragleave: e => e.currentTarget.classList.remove('drop'),
      ondrop: e => {
        e.preventDefault();
        e.currentTarget.classList.remove('drop');
        ctx.commit(ctx.board().update(e.dataTransfer.getData('text/plain'), { dueDate: iso }), `Termen mutat pe ${formatDate(iso)}`);
      },
    },
    h('div', { class: 'cal-day' }, h('span', {}, String(Number(iso.slice(8)))),
      h('button', { class: 'mini add-here', title: `Sarcină nouă pe ${formatDate(iso)}`, onclick: () => ctx.quickAddOn(iso) }, icon('plus', 13))),
    (byDay[iso] ?? []).map(chip));

  return h('div', { class: 'calendar' },
    h('div', { class: 'cal-head' },
      h('button', { class: 'icon', title: 'Luna trecută', onclick: go(-1) }, icon('chevronL')),
      h('h2', {}, `${MONTHS[cursor.month]} ${cursor.year}`),
      h('button', { class: 'icon', title: 'Luna următoare', onclick: go(1) }, icon('chevronR')),
      h('button', { class: 'ghost', onclick: () => { cursor = null; ctx.render(); } }, 'Azi'),
      h('span', { class: 'spacer' }),
      noDate ? h('button', { class: 'ghost small', onclick: () => ctx.setFilters({ due: 'none' }, 'list') }, `${noDate} fără termen →`) : null),
    h('div', { class: 'cal-grid' },
      WEEKDAYS.map(d => h('div', { class: 'cal-weekday' }, d)),
      monthGrid(cursor.year, cursor.month).map(cell)),
    agenda(byDay, monthKey, ctx),
    h('p', { class: 'hint' }, 'Trage o sarcină pe altă zi pentru a-i schimba termenul.'));
}

// Список задач месяца по дням — удобно на телефоне, где клетки маленькие
function agenda(byDay, monthKey, ctx) {
  const days = Object.keys(byDay).filter(d => d.startsWith(monthKey)).sort();
  return h('div', { class: 'cal-agenda' },
    days.length ? days.map(day => h('div', { class: `agenda-day${day === ctx.today() ? ' today' : ''}` },
      h('div', { class: 'agenda-date' }, formatDate(day).slice(0, 5), h('span', { class: 'muted' }, dueLabel(day, ctx.today()))),
      byDay[day].map(task => h('button', { class: `agenda-item t-${task.type}${task.status === 'done' ? ' is-done' : ''}`, onclick: () => ctx.openEdit(task) }, task.title))))
    : h('p', { class: 'muted' }, 'Nicio sarcină cu termen în această lună.'));
}
