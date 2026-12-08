// ===== Склеивает ООП (данные) и функциональный код (обработка) =====
import { Task, BugTask, FeatureTask, STATUSES, STATUS_LABELS } from '../oop/Task.js';
import { User } from '../oop/User.js';
import { Storage } from '../oop/Storage.js';
import { Board } from '../oop/Board.js';
import { ExcelExporter } from '../oop/ExcelExporter.js';
import { pipe } from '../functional/core.js';
import { applyFilter, DUE_LABELS, byDue } from '../functional/filters.js';
import { sortBy, SORT_LABELS } from '../functional/sorting.js';
import { summary, workloadByUser, overdueCount, allTags } from '../functional/stats.js';
import { createHistory, push, undo, redo, canUndo, canRedo } from '../functional/history.js';
import { buildReport } from '../functional/report.js';
import { parseQuickAdd, hasTokens } from '../functional/quickadd.js';
import { formatDate, dueLabel, msToIso } from '../functional/dates.js';
import { h, icon } from './dom.js';
import { seed } from './seed.js';
import { avatar, tagChip, PRIORITY_LABELS, TYPE_LABELS } from './components.js';
import { setupTooltip } from './tooltip.js';
import { boardView } from './views/board.js';
import { listView } from './views/list.js';
import { calendarView } from './views/calendar.js';
import { statsView } from './views/stats.js';

// ---------- состояние ----------
const storage = new Storage();
// Первый запуск — пустая доска и пустая команда (демо можно загрузить в окне «Echipa»)
const initial = storage.load() ?? { board: new Board(), users: [] };
let users = initial.users;
let history = createHistory(initial.board); // history.present — текущая доска
const EMPTY_FILTERS = Object.freeze({ text: '', type: '', assignee: '', tag: '', due: '' });
let filters = EMPTY_FILTERS;
let sortKey = storage.getPref('sort', 'priority');
let view = location.hash.slice(1) || storage.getPref('view', 'board'); // ссылка вида …/#calendar

const VIEWS = { board: boardView, list: listView, calendar: calendarView, stats: statsView };
const $ = id => document.getElementById(id);
const board = () => history.present;
const userById = id => users.find(u => u.id === id);
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD
const isFiltered = () => Object.keys(EMPTY_FILTERS).some(k => filters[k] !== EMPTY_FILTERS[k]);
const parseTags = text => text.split(/[,\s]+/).map(t => t.replace(/^#/, '')).filter(Boolean);

function save() { storage.save(board(), users); }

// Любое изменение доски проходит здесь: история → сохранение → перерисовка
function commit(nextBoard, message) {
  const before = history;
  history = push(history, nextBoard);
  if (history === before) return;
  save();
  render();
  if (message) toast(message, { label: 'Anulează', run: () => travel(undo) });
}
function travel(fn) {
  const before = history;
  history = fn(history);
  if (history === before) return;
  save();
  render();
}

// Контекст для видов: всё, что им нужно, без глобальных переменных
const ctx = {
  board, today, userById, isFiltered, commit,
  users: () => users,
  filters: () => filters,
  render: () => render(),
  openEdit: task => openEdit(task),
  setFilters: (patch, toView) => setFilters(patch, toView),
  filterTag: tag => setFilters({ tag: filters.tag === tag ? '' : tag }),
  quickAddOn: iso => {
    $('f-due').value = iso;
    toggleOptions(true);
    $('f-title').focus();
    updatePreview();
  },
};

// ---------- уведомления ----------
function toast(text, action) {
  const el = h('div', { class: 'toast' }, h('span', {}, text),
    action && h('button', { onclick: () => { action.run(); el.remove(); } }, action.label));
  $('toasts').append(el);
  // одновременно показываем не больше двух уведомлений
  [...$('toasts').children].slice(0, -2).forEach(old => old.remove());
  setTimeout(() => el.classList.add('out'), 4600);
  setTimeout(() => el.remove(), 5000);
}

function download(blob, filename) {
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- тема ----------
const THEME_KEY = 'taskboard-theme';
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  $('theme').replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon'));
}
const toggleTheme = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

// ---------- рендер ----------
// Конвейер: фильтр → сортировка (группировку по колонкам делает сам вид)
const visibleTasks = () => pipe(applyFilter(filters, today()), sortBy(sortKey))(board().tasks);

const history_replace = v => window.history.replaceState(null, '', `#${v}`);

function setView(next) {
  view = VIEWS[next] ? next : 'board';
  storage.setPref('view', view);
  history_replace(view);
  render();
}

function renderSummary(visible) {
  const all = board().tasks;
  const s = summary(all);
  const late = overdueCount(all, today());
  const load = workloadByUser(all);
  $('summary').replaceChildren(
    h('div', { class: 'sum-main' },
      h('span', {}, h('b', {}, String(s.total)), ' sarcini'),
      h('span', { class: 'dotsep' }), h('span', {}, h('b', {}, String(s.byStatus.doing ?? 0)), ' în lucru'),
      h('span', { class: 'dotsep' }), h('span', {}, h('b', {}, `${s.rate}%`), ' gata'),
      h('span', { class: 'sum-bar', title: `${s.rate}% finalizat` }, h('span', { style: `width:${s.rate}%` })),
      late ? h('button', { class: 'pill late', onclick: () => setFilters({ due: 'overdue' }) }, `${late} întârziate`) : null,
      isFiltered() ? h('span', { class: 'muted' }, `Afișate ${visible.length} din ${all.length}`) : null),
    h('div', { class: 'sum-people' }, users.map(u =>
      h('button', { class: `person${filters.assignee === u.id ? ' active' : ''}`, title: `${u.name}: ${load[u.id] ?? 0} puncte active. Clic = filtru`,
        onclick: () => setFilters({ assignee: filters.assignee === u.id ? '' : u.id }) },
        avatar(u, 'sm'), h('span', {}, String(load[u.id] ?? 0))))));
}

function renderFilterChips() {
  const t = today();
  $('due-chips').replaceChildren(...Object.entries(DUE_LABELS).map(([key, label]) => {
    const n = key ? board().tasks.filter(byDue(key, t)).length : board().tasks.length;
    return h('button', { type: 'button', class: filters.due === key ? 'on' : '', 'aria-pressed': String(filters.due === key),
      onclick: () => setFilters({ due: key }) }, label, h('span', { class: 'n' }, String(n)));
  }));
  const tags = allTags(board().tasks);
  $('tag-chips').replaceChildren(...tags.map(tag => tagChip(tag, ctx.filterTag, filters.tag === tag)));
}

function render() {
  const visible = visibleTasks();
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  document.body.dataset.view = view;
  renderSummary(visible);
  renderFilterChips();
  $('view').replaceChildren(VIEWS[view](visible, ctx));
  $('undo').disabled = !canUndo(history);
  $('redo').disabled = !canRedo(history);
  $('clear-filters').disabled = !isFiltered();
  const active = Object.keys(EMPTY_FILTERS).filter(k => k !== 'text' && filters[k] !== EMPTY_FILTERS[k]).length;
  $('flt-toggle').textContent = active ? `Filtre · ${active}` : 'Filtre';
  $('flt-toggle').classList.toggle('on', active > 0);
}

// ---------- фильтры ----------
function setFilters(patch, toView) {
  filters = { ...filters, ...patch };
  $('flt-text').value = filters.text;
  $('flt-type').value = filters.type;
  $('flt-assignee').value = filters.assignee;
  if (toView) setView(toView); else render();
}

function setupFilters() {
  $('sort').replaceChildren(...Object.entries(SORT_LABELS).map(([k, label]) => h('option', { value: k }, label)));
  $('sort').value = sortKey;
  $('flt-text').addEventListener('input', e => setFilters({ text: e.target.value }));
  $('flt-type').addEventListener('change', e => setFilters({ type: e.target.value }));
  $('flt-assignee').addEventListener('change', e => setFilters({ assignee: e.target.value }));
  $('sort').addEventListener('change', e => { sortKey = e.target.value; storage.setPref('sort', sortKey); render(); });
  $('clear-filters').addEventListener('click', () => setFilters(EMPTY_FILTERS));
  // На телефоне фильтры свёрнуты под кнопкой «Filtre»
  $('flt-toggle').addEventListener('click', () => {
    const open = document.querySelector('.filter-panel').classList.toggle('open');
    $('flt-toggle').setAttribute('aria-expanded', String(open));
  });
}

// ---------- добавление ----------
function extraField(type, prefix, values = {}) {
  if (type === 'bug')
    return h('select', { id: `${prefix}-severity` }, ['minor', 'major', 'critical'].map(v =>
      h('option', { value: v, selected: v === (values.severity ?? 'minor') }, v)));
  if (type === 'feature')
    return h('input', { id: `${prefix}-estimate`, type: 'number', min: 1, max: 40, value: values.estimate ?? 3 });
  return null;
}
const extraValue = (type, prefix) =>
  type === 'bug' ? { severity: $(`${prefix}-severity`)?.value ?? 'minor' }
  : type === 'feature' ? { estimate: Number($(`${prefix}-estimate`)?.value) || 1 } : {};

function updateExtra(prefix, type, values) {
  $(`${prefix}-extra-wrap`).hidden = type === 'task';
  $(`${prefix}-extra-label`).textContent = type === 'bug' ? 'Severitate' : 'Story points';
  $(`${prefix}-extra`).replaceChildren(extraField(type, prefix, values) ?? '');
}

function toggleOptions(force) {
  const open = force ?? $('f-options').hidden;
  $('f-options').hidden = !open;
  $('f-more').setAttribute('aria-expanded', String(open));
  $('f-more').classList.toggle('on', open);
}

// Что получится из введённой строки — показываем до нажатия «Adaugă»
function readQuickAdd() {
  const parsed = parseQuickAdd($('f-title').value, users, today());
  const type = parsed.type ?? $('f-type').value;
  return {
    type,
    data: {
      title: parsed.title,
      priority: parsed.priority ?? Number($('f-prio').value),
      assigneeId: parsed.assigneeId ?? ($('assignee-select').value || null),
      dueDate: parsed.dueDate ?? ($('f-due').value || null),
      tags: [...parsed.tags, ...parseTags($('f-tags').value)],
      ...(type === $('f-type').value ? extraValue(type, 'f') : {}),
    },
    parsed,
  };
}

function updatePreview() {
  const { type, data, parsed } = readQuickAdd();
  const show = $('f-title').value.trim() && (hasTokens(parsed) || !$('f-options').hidden || data.dueDate || data.tags.length);
  $('f-preview').replaceChildren(...(show ? [
    h('span', { class: 'muted' }, 'Va fi creată:'),
    h('span', { class: `type-badge t-${type}` }, TYPE_LABELS[type]),
    h('b', {}, data.title || '…'),
    data.priority !== 2 ? h('span', { class: `prio-text p-${data.priority}` }, PRIORITY_LABELS[data.priority]) : null,
    data.assigneeId ? h('span', { class: 'who' }, avatar(userById(data.assigneeId), 'sm'), userById(data.assigneeId)?.name) : null,
    data.dueDate ? h('span', { class: 'chip due' }, icon('calendar', 13), `${dueLabel(data.dueDate, today())} · ${formatDate(data.dueDate)}`) : null,
    ...data.tags.map(tag => tagChip(tag.toLowerCase())),
  ] : []));
}

function setupForm() {
  $('f-type').addEventListener('change', () => { updateExtra('f', $('f-type').value); updatePreview(); });
  updateExtra('f', 'task');
  $('f-more').addEventListener('click', () => { toggleOptions(); updatePreview(); });
  ['f-title', 'f-tags', 'f-due', 'f-prio', 'assignee-select'].forEach(id => $(id).addEventListener('input', updatePreview));

  $('add-form').addEventListener('submit', e => {
    e.preventDefault();
    const { type, data } = readQuickAdd();
    if (!data.title) { toast('Scrie și un titlu, nu doar etichete'); return; }
    const Cls = { bug: BugTask, feature: FeatureTask }[type] ?? Task;
    commit(board().add(new Cls(data)));
    toast(`Adăugat: „${data.title}”`);
    ['f-title', 'f-due', 'f-tags'].forEach(id => { $(id).value = ''; });
    updatePreview();
    $('f-title').focus(); // можно сразу вводить следующую
  });
}

// ---------- редактирование (диалог) ----------
let editing = null;
let draftChecklist = [];

function renderChecklist() {
  const done = draftChecklist.filter(i => i.done).length;
  const total = draftChecklist.length;
  $('e-progress').textContent = total ? `${done} din ${total}` : '';
  $('e-progress-bar').style.width = total ? `${(done / total) * 100}%` : '0';
  $('e-progress-bar').parentElement.hidden = !total;
  $('e-checklist').replaceChildren(...draftChecklist.map((item, i) => h('li', { class: item.done ? 'done' : '' },
    h('input', { type: 'checkbox', checked: item.done, 'aria-label': 'Bifat',
      onchange: () => { draftChecklist = draftChecklist.map((it, j) => (j === i ? { ...it, done: !it.done } : it)); renderChecklist(); } }),
    h('input', { class: 'check-text', value: item.text, 'aria-label': 'Pas',
      oninput: e => { draftChecklist = draftChecklist.map((it, j) => (j === i ? { ...it, text: e.target.value } : it)); } }),
    h('button', { type: 'button', class: 'mini', title: 'Șterge pasul',
      onclick: () => { draftChecklist = draftChecklist.filter((_, j) => j !== i); renderChecklist(); } }, icon('x', 14)))));
}

function openEdit(task) {
  editing = task;
  draftChecklist = task.checklist.map(i => ({ ...i }));
  $('e-type').replaceChildren(h('span', { class: `type-badge t-${task.type}` }, task.describe()));
  $('e-created').textContent = `creată ${formatDate(msToIso(task.createdAt))}${task.completedAt ? ` · finalizată ${formatDate(msToIso(task.completedAt))}` : ''}`;
  $('e-title').value = task.title;
  $('e-desc').value = task.description;
  $('e-status').replaceChildren(...STATUSES.map(st => h('option', { value: st, selected: st === task.status }, STATUS_LABELS[st])));
  $('e-prio').value = String(task.priority);
  $('e-assignee').replaceChildren(h('option', { value: '' }, '— nimeni —'),
    ...users.map(u => h('option', { value: u.id, selected: u.id === task.assigneeId }, u.name)));
  $('e-due').value = task.dueDate ?? '';
  $('e-tags').value = task.tags.join(', ');
  updateExtra('e', task.type, task);
  renderChecklist();
  $('edit-dialog').showModal();
  $('e-title').focus();
}

function setupDialogs() {
  // Любая кнопка с data-close закрывает свой диалог
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  // Клик по затемнённому фону закрывает диалог
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  $('e-check-new').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const text = e.target.value.trim();
    if (!text) return;
    draftChecklist = [...draftChecklist, { text, done: false }];
    e.target.value = '';
    renderChecklist();
  });

  $('edit-form').addEventListener('submit', () => {
    if (!editing) return;
    commit(board().update(editing.id, {
      title: $('e-title').value.trim() || editing.title,
      description: $('e-desc').value.trim(),
      status: $('e-status').value,
      priority: Number($('e-prio').value),
      assigneeId: $('e-assignee').value || null,
      dueDate: $('e-due').value || null,
      tags: parseTags($('e-tags').value),
      checklist: draftChecklist.filter(i => i.text.trim()),
      ...extraValue(editing.type, 'e'),
    }), 'Modificări salvate');
    editing = null;
  });
  $('e-duplicate').addEventListener('click', () => {
    commit(board().duplicate(editing.id), 'Sarcină duplicată');
    $('edit-dialog').close();
  });
  $('e-delete').addEventListener('click', () => {
    commit(board().remove(editing.id), `„${editing.title}” a fost ștearsă`);
    $('edit-dialog').close();
  });
}

// ---------- команда ----------
function renderTeam() {
  const counts = board().tasks.reduce((acc, t) => ({ ...acc, [t.assigneeId]: (acc[t.assigneeId] ?? 0) + 1 }), {});
  $('team-list').replaceChildren(...(users.length ? users.map(u => h('li', {},
    avatar(u),
    h('span', { class: 'name' }, u.name),
    h('span', { class: 'muted' }, `${counts[u.id] ?? 0} sarcini`),
    h('button', { class: 'mini', title: `Elimină pe ${u.name}`, onclick: () => removeUser(u) }, icon('x', 14))))
    : [h('li', { class: 'muted' }, 'Nicio persoană în echipă.')]));
}

function removeUser(user) {
  users = users.filter(u => u.id !== user.id);
  // задачи этого человека остаются, но без ответственного
  history = push(history, board().updateWhere(t => t.assigneeId === user.id, { assigneeId: null }));
  if (filters.assignee === user.id) filters = { ...filters, assignee: '' };
  afterUsersChanged();
  toast(`${user.name} a fost eliminat(ă) din echipă`);
}

function afterUsersChanged() {
  save();
  setupSelects();
  renderTeam();
  render();
}

function setupTeam() {
  $('team').addEventListener('click', () => { renderTeam(); $('team-dialog').showModal(); });
  $('team-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('t-name').value.trim();
    if (!name) return;
    users = [...users, new User({ name, color: $('t-color').value })];
    $('t-name').value = '';
    afterUsersChanged();
  });
  $('clear-data').addEventListener('click', () => {
    if (!confirm('Ștergi toate sarcinile și echipa?')) return;
    users = [];
    filters = EMPTY_FILTERS;
    commit(new Board(), 'Toate datele au fost șterse');
    afterUsersChanged();
    $('team-dialog').close();
  });
  $('reset-data').addEventListener('click', () => {
    if (!confirm('Înlocuiești toate datele cu exemplul demo?')) return;
    const demo = seed();
    users = demo.users;
    commit(demo.board, 'Exemplu demo încărcat');
    afterUsersChanged();
    $('team-dialog').close();
  });
}

// Перерисовать списки пользователей во всех выпадающих меню
function setupSelects() {
  const opts = (...first) => [...first, ...users.map(u => h('option', { value: u.id }, u.name))];
  $('assignee-select').replaceChildren(...opts(h('option', { value: '' }, '— nimeni —')));
  $('flt-assignee').replaceChildren(...opts(h('option', { value: '' }, 'Toți responsabilii'), h('option', { value: 'none' }, 'Fără responsabil')));
  $('flt-assignee').value = filters.assignee;
}

// ---------- экспорт / импорт / клавиши ----------
function exportExcel() {
  const report = buildReport(board().tasks, users, today());                 // функционально: данные отчёта
  download(new ExcelExporter().toBlob(report), `taskboard-${today()}.xlsx`); // ООП: сборка файла
  toast('Raport Excel descărcat');
}

function setupTools() {
  document.querySelectorAll('[data-icon]').forEach(el => el.prepend(icon(el.dataset.icon)));
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('undo').addEventListener('click', () => travel(undo));
  $('redo').addEventListener('click', () => travel(redo));
  $('theme').addEventListener('click', toggleTheme);
  $('help').addEventListener('click', () => $('help-dialog').showModal());
  $('export-xlsx').addEventListener('click', exportExcel);
  $('export').addEventListener('click', () => {
    download(new Blob([Storage.serialize(board(), users)], { type: 'application/json' }), `taskboard-${today()}.json`);
    toast('Copie JSON salvată');
  });
  $('import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = Storage.parse(await file.text());
      users = data.users;
      commit(data.board, `Importat: ${data.board.tasks.length} sarcini`);
      afterUsersChanged();
    } catch { toast('Fișier invalid — trebuie un JSON salvat din Taskboard'); }
    e.target.value = '';
  });

  document.addEventListener('keydown', e => {
    const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    if (e.key === 'Escape' && document.activeElement === $('flt-text')) { setFilters({ text: '' }); $('flt-text').blur(); return; }
    if (typing || document.querySelector('dialog[open]')) return;
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); travel(e.shiftKey ? redo : undo); }
      if (k === 'y') { e.preventDefault(); travel(redo); }
      return;
    }
    if (e.altKey) return;
    const actions = {
      n: () => $('f-title').focus(),
      '/': () => $('flt-text').focus(),
      '?': () => $('help-dialog').showModal(),
      e: exportExcel,
      t: toggleTheme,
      1: () => setView('board'), 2: () => setView('list'), 3: () => setView('calendar'), 4: () => setView('stats'),
    };
    const action = actions[e.key.toLowerCase()];
    if (action) { e.preventDefault(); action(); }
  });
}

if (!VIEWS[view]) view = 'board';
window.addEventListener('hashchange', () => setView(location.hash.slice(1)));
applyTheme(document.documentElement.dataset.theme || 'light');
setupTools();
setupSelects();
setupForm();
setupFilters();
setupDialogs();
setupTeam();
setupTooltip($('view'));
render();
