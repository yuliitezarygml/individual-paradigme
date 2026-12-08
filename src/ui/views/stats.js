// Вид «Statistică» — показатели и графики (SVG). Все числа считают чистые функции из functional/stats.js
import { h, s } from '../dom.js';
import { STATUSES, STATUS_LABELS } from '../../oop/Task.js';
import { summary, completedPerDay, avgCycleDays, workloadByUser, tagCounts, overdueCount } from '../../functional/stats.js';
import { formatDate } from '../../functional/dates.js';
import { avatar, tagChip, typeBadge, emptyState, TYPE_LABELS } from '../components.js';

// Столбик со скруглённым концом (4px) и прямым основанием
const colPath = (x, y, w, hgt, r = 4) => {
  const rr = Math.min(r, hgt, w / 2);
  return `M${x},${y + hgt}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + hgt}Z`;
};
const barPath = (x, y, w, hgt, r = 4) => {
  const rr = Math.min(r, w, hgt / 2);
  return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + hgt - rr}Q${x + w},${y + hgt} ${x + w - rr},${y + hgt}H${x}Z`;
};

const tile = (label, value, note, tone = '') =>
  h('div', { class: `kpi ${tone}` }, h('div', { class: 'kpi-label' }, label), h('div', { class: 'kpi-value' }, value), note ? h('div', { class: 'kpi-note' }, note) : null);

const panel = (title, subtitle, ...body) =>
  h('section', { class: 'chart-panel' }, h('h3', {}, title), subtitle ? h('p', { class: 'chart-sub' }, subtitle) : null, ...body);

// Столбцы: завершено по дням (одна серия — без легенды, заголовок её называет)
function perDayChart(data) {
  // На телефоне рисуем в более узкой системе координат, чтобы текст не становился крошечным
  const narrow = matchMedia('(max-width: 820px)').matches;
  const W = narrow ? 360 : 640, H = narrow ? 200 : 220, pad = { l: 24, r: 6, t: 16, b: 26 };
  const every = narrow ? 3 : 2;
  const max = Math.max(2, ...data.map(d => d[1]));
  const step = (W - pad.l - pad.r) / data.length;
  const bw = Math.min(24, step * 0.62);
  const y = v => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, Math.ceil(max / 2), max];
  const peak = data.reduce((best, d) => (d[1] > best[1] ? d : best), data[0]);
  const none = data.every(d => d[1] === 0);
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Sarcini finalizate pe zi' },
    ticks.map(t => [
      s('line', { x1: pad.l, x2: W - pad.r, y1: y(t), y2: y(t), class: t === 0 ? 'axis' : 'grid' }),
      s('text', { x: pad.l - 8, y: y(t) + 4, class: 'tick', 'text-anchor': 'end' }, String(t)),
    ]),
    data.map(([day, v], i) => {
      const x = pad.l + i * step + (step - bw) / 2;
      return s('g', { class: 'hit', 'data-tip': `${formatDate(day)}: ${v} finalizate` },
        s('rect', { x: pad.l + i * step, y: pad.t, width: step, height: H - pad.t - pad.b, class: 'hit-area' }),
        v ? s('path', { d: colPath(x, y(v), bw, y(0) - y(v)), class: 'bar s-done' }) : null,
        (data.length - 1 - i) % every === 0
          ? s('text', { x: x + bw / 2, y: H - 8, class: 'tick', 'text-anchor': 'middle' }, i === data.length - 1 ? 'azi' : day.slice(8) + '.' + day.slice(5, 7))
          : null,
        day === peak[0] && v ? s('text', { x: x + bw / 2, y: y(v) - 6, class: 'val', 'text-anchor': 'middle' }, String(v)) : null);
    }),
    none ? s('text', { x: (W + pad.l) / 2, y: H / 2 - 4, class: 'chart-empty', 'text-anchor': 'middle' },
      narrow ? 'Încă nicio sarcină finalizată' : 'Încă nicio sarcină finalizată — mut-o în „Gata” și apare aici') : null);
}

// Полоса 100%: доли статусов (легенда + подписи прямо на графике)
function statusStrip(byStatus, total) {
  let acc = 0;
  const segs = STATUSES.map(st => {
    const n = byStatus[st] ?? 0;
    const seg = { st, n, from: acc, share: total ? n / total : 0 };
    acc += seg.share;
    return seg;
  });
  const W = 640, H = 28, gap = 2;
  return h('div', {},
    s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart strip', role: 'img', 'aria-label': 'Sarcini pe status' },
      segs.filter(g => g.n).map(g => s('g', { class: 'hit', 'data-tip': `${STATUS_LABELS[g.st]}: ${g.n} (${Math.round(g.share * 100)}%)` },
        s('rect', { x: g.from * W + (g.from ? gap / 2 : 0), y: 0, width: Math.max(0, g.share * W - gap), height: H, rx: 4, class: `bar s-${g.st}` })))),
    h('div', { class: 'legend' }, segs.map(g =>
      h('span', { class: 'legend-item' }, h('i', { class: `swatch s-${g.st}` }), STATUS_LABELS[g.st], h('b', {}, ` ${g.n}`),
        h('span', { class: 'muted' }, ` · ${Math.round(g.share * 100)}%`)))));
}

// Горизонтальные полосы с подписями слева и значением справа (одна серия)
function hbars(rows, { label, value, tip, cls = () => 's-todo' }) {
  const max = Math.max(1, ...rows.map(value));
  return h('div', { class: 'hbars' }, rows.map(r =>
    h('div', { class: 'hbar-row hit', 'data-tip': tip(r) },
      h('div', { class: 'hbar-label' }, label(r)),
      h('div', { class: 'hbar-track' },
        s('svg', { viewBox: '0 0 100 16', preserveAspectRatio: 'none', class: 'hbar-svg' },
          value(r) ? s('path', { d: barPath(0, 0, (value(r) / max) * 100, 16, 2), class: `bar ${cls(r)}` }) : null)),
      h('div', { class: 'hbar-value' }, String(value(r))))));
}

export function statsView(tasks, ctx) {
  const all = ctx.board().tasks;
  if (!all.length) return emptyState('Încă nu există date', 'Adaugă câteva sarcini, iar statistica apare aici.');
  const today = ctx.today();
  const sum = summary(all);
  const perDay = completedPerDay(all, today, 14);
  const last7 = perDay.slice(-7).reduce((n, d) => n + d[1], 0);
  const cycle = avgCycleDays(all);
  const late = overdueCount(all, today);
  const load = workloadByUser(all);
  const users = ctx.users();
  const people = users.map(u => ({ u, pts: load[u.id] ?? 0, open: all.filter(t => t.assigneeId === u.id && t.status !== 'done').length }));
  const tags = tagCounts(all).slice(0, 8);

  return h('div', { class: 'stats-view' },
    h('div', { class: 'kpis' },
      tile('Total sarcini', String(sum.total), `${sum.byStatus.doing ?? 0} în lucru acum`),
      tile('Finalizate', `${sum.rate}%`, `${sum.byStatus.done ?? 0} din ${sum.total}`),
      tile('Ultimele 7 zile', String(last7), 'sarcini finalizate'),
      tile('Timp mediu', cycle == null ? '—' : `${cycle.toFixed(1)} zile`, 'de la creare la final'),
      tile('Întârziate', String(late), late ? 'necesită atenție' : 'totul la timp', late ? 'bad' : 'good')),
    h('div', { class: 'chart-grid' },
      panel('Sarcini finalizate pe zi', 'Ultimele 14 zile', perDayChart(perDay)),
      panel('Distribuție pe status', `${sum.total} sarcini`, statusStrip(sum.byStatus, sum.total),
        h('h4', { class: 'sub-head' }, 'Pe tip'),
        hbars(Object.keys(TYPE_LABELS).map(k => [k, sum.byType[k] ?? 0]), {
          label: ([k]) => h('span', { class: `type-badge t-${k}` }, TYPE_LABELS[k]),
          value: ([, n]) => n,
          tip: ([k, n]) => `${TYPE_LABELS[k]}: ${n} sarcini`,
          cls: ([k]) => `t-${k}`,
        })),
      panel('Încărcare activă', 'Puncte în sarcini nefinalizate (bug critic = 5, feature = story points)',
        people.length ? hbars(people, {
          label: p => h('span', { class: 'who' }, avatar(p.u, 'sm'), p.u.name),
          value: p => p.pts,
          tip: p => `${p.u.name}: ${p.pts} puncte în ${p.open} sarcini deschise`,
        }) : h('p', { class: 'muted' }, 'Nicio persoană în echipă.')),
      panel('Etichete populare', 'Clic pe o etichetă pentru a filtra tabla',
        tags.length ? hbars(tags, {
          label: ([tag]) => tagChip(tag, t => ctx.setFilters({ tag: t }, 'board')),
          value: ([, n]) => n,
          tip: ([tag, n]) => `#${tag}: ${n} sarcini`,
        }) : h('p', { class: 'muted' }, 'Nicio etichetă încă.'))));
}
