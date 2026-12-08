// ===== ФУНКЦИОНАЛЬНО: строит XML-части файла Excel из данных отчёта =====
// Каждая функция — чистая: данные на входе, строка XML на выходе.
import { excelSerial } from './dates.js';

// Цвета графиков (проверенная категориальная палитра) и оформления
export const COLORS = { blue: '257DE0', orange: 'F47230', aqua: '00B894', header: '1F2937', line: 'D1D5DB', grid: 'E5E7EB' };

// ---------- ячейки ----------
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const colName = i => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
const ref = (c, r) => `${colName(c)}${r}`;

// Ячейка описывается объектом { v, s, f } — значение, стиль, формула
const cellXml = (c, r) => cell => {
  if (cell == null) return '';
  const { v, s = 0, f } = typeof cell === 'object' ? cell : { v: cell };
  const at = `r="${ref(c, r)}" s="${s}"`;
  if (f) return `<c ${at}><f>${esc(f)}</f>${v != null ? `<v>${v}</v>` : ''}</c>`;
  if (v == null || v === '') return `<c ${at}/>`;
  if (typeof v === 'number') return `<c ${at}><v>${v}</v></c>`;
  return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
};

const rowXml = (r, cells, height) =>
  `<row r="${r}"${height ? ` ht="${height}" customHeight="1"` : ''}>${cells.map((cell, c) => cellXml(c, r)(cell)).join('')}</row>`;

// rows: { [номерСтроки]: [ячейки...] }
const sheetDataXml = (rows, heights = {}) =>
  `<sheetData>${Object.keys(rows).map(Number).sort((a, b) => a - b).map(r => rowXml(r, rows[r], heights[r])).join('')}</sheetData>`;

const colsXml = widths =>
  `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`;

// ---------- стили ----------
// Индексы стилей ячеек (cellXfs) — используются как s: S.header и т.д.
export const S = {
  normal: 0, title: 1, subtitle: 2, header: 3, text: 4, date: 5, num: 6, late: 7,
  todo: 8, doing: 9, done: 10, percent: 11, kpiLabel: 12, kpiValue: 13, high: 14, lateDate: 15, total: 16, wrap: 17,
};

export const stylesXml = () => {
  const fonts = [
    '<font><sz val="11"/><name val="Calibri"/></font>',
    '<font><b/><sz val="18"/><color rgb="FF1F2937"/><name val="Calibri"/></font>',
    '<font><i/><sz val="10"/><color rgb="FF6B7280"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><color rgb="FFB91C1C"/><name val="Calibri"/></font>',
    '<font><b/><sz val="14"/><color rgb="FF1F2937"/><name val="Calibri"/></font>',
    '<font><b/><sz val="11"/><name val="Calibri"/></font>',
  ];
  const fill = rgb => `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    fill(COLORS.header), fill('DBEAFE'), fill('FFEDD5'), fill('CCFBF1'), fill('FEE2E2'), fill('F3F4F6')];
  const side = n => `<${n} style="thin"><color rgb="FF${COLORS.line}"/></${n}>`;
  const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
    `<border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border>`];
  // [шрифт, заливка, рамка, формат числа, выравнивание]
  const xf = ([font, fillId, border, numFmt = 0, align = '']) =>
    `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fillId}" borderId="${border}" applyFont="1" applyFill="1" applyBorder="1"${numFmt ? ' applyNumberFormat="1"' : ''}${align ? ` applyAlignment="1"><alignment ${align}/></xf>` : '/>'}`;
  const C = 'horizontal="center" vertical="center"', L = 'vertical="center"';
  const xfs = [
    [0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 2, 1, 0, C + ' wrapText="1"'], [0, 0, 1, 0, L],
    [0, 0, 1, 164, C], [0, 0, 1, 0, C], [4, 6, 1, 0, C],
    [0, 3, 1, 0, C], [0, 4, 1, 0, C], [0, 5, 1, 0, C],
    [5, 0, 1, 9, C], [6, 7, 1, 0, L], [5, 0, 1, 0, C], [4, 0, 1, 0, C], [4, 6, 1, 164, C], [6, 7, 1, 0, C],
    [0, 0, 1, 0, L + ' wrapText="1"'],
  ];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts>
<fonts count="${fonts.length}">${fonts.join('')}</fonts>
<fills count="${fills.length}">${fills.join('')}</fills>
<borders count="${borders.length}">${borders.join('')}</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${xfs.length}">${xfs.map(xf).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
};

// ---------- лист «Sarcini» ----------
const statusStyle = { todo: S.todo, doing: S.doing, done: S.done };
const HEAD_ROW = 4;

const taskRow = r => [
  { v: r.nr, s: S.num },
  { v: r.title, s: S.wrap },
  { v: r.type, s: S.num },
  { v: r.statusLabel, s: statusStyle[r.status] },
  { v: r.priorityLabel, s: r.priority === 1 ? S.high : S.num },
  { v: r.assignee, s: S.text },
  r.dueDate ? { v: excelSerial(r.dueDate), s: r.overdue ? S.lateDate : S.date } : { v: '', s: S.num },
  r.daysLeft == null ? { v: '', s: S.num } : { v: r.daysLeft, s: r.overdue ? S.late : S.num },
  { v: r.points, s: S.num },
  { v: r.tags, s: S.text },
  { v: r.details, s: S.text },
];

export const tasksSheetXml = report => {
  const last = HEAD_ROW + Math.max(report.rows.length, 1);
  const headers = ['Nr', 'Titlu', 'Tip', 'Status', 'Prioritate', 'Responsabil', 'Termen', 'Zile rămase', 'Puncte', 'Etichete', 'Detalii'];
  const rows = {
    1: [{ v: 'Taskboard — raport de sarcini', s: S.title }],
    2: [{ v: `Exportat la ${report.today.split('-').reverse().join('.')} · ${report.rows.length} sarcini · „Zile rămase” calculate la data exportului`, s: S.subtitle }],
    [HEAD_ROW]: headers.map(v => ({ v, s: S.header })),
    ...Object.fromEntries(report.rows.map((r, i) => [HEAD_ROW + 1 + i, taskRow(r)])),
  };
  const dataBar = report.rows.length
    ? `<conditionalFormatting sqref="I${HEAD_ROW + 1}:I${last}"><cfRule type="dataBar" priority="1"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF${COLORS.blue}"/></dataBar></cfRule></conditionalFormatting>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0" showGridLines="0" tabSelected="1"><pane ySplit="${HEAD_ROW}" topLeftCell="A${HEAD_ROW + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="20" customHeight="1"/>
${colsXml([6, 44, 11, 12, 12, 20, 13, 13, 10, 20, 30])}
${sheetDataXml(rows, { 1: 30, [HEAD_ROW]: 26 })}
<autoFilter ref="A${HEAD_ROW}:K${last}"/>
<mergeCells count="2"><mergeCell ref="A1:K1"/><mergeCell ref="A2:K2"/></mergeCells>
${dataBar}
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
};

// ---------- лист «Statistică» ----------
// Расположение таблиц на листе (нужно и графикам, чтобы ссылаться на ячейки)
export const statsLayout = report => {
  const status = { head: 11, first: 12, last: 11 + report.byStatus.length };
  const type = { head: status.last + 3, first: status.last + 4, last: status.last + 3 + report.byType.length };
  const user = { head: type.last + 3, first: type.last + 4, last: type.last + 3 + Math.max(report.byUser.length, 1) };
  return { status, type, user };
};

export const statsSheetXml = report => {
  const L = statsLayout(report);
  const { kpi } = report;
  const kpiRow = (label, cell) => [{ v: label, s: S.kpiLabel }, cell];
  const table = (pos, headers, data, styleFor) => ({
    [pos.head]: headers.map(v => ({ v, s: S.header })),
    ...Object.fromEntries(data.map((row, i) => [pos.first + i, row.map((v, c) => ({ v, s: styleFor(c) }))])),
  });
  const rows = {
    1: [{ v: 'Taskboard — statistică', s: S.title }],
    2: [{ v: `Exportat la ${report.today.split('-').reverse().join('.')}`, s: S.subtitle }],
    4: kpiRow('Total sarcini', { v: kpi.total, s: S.kpiValue }),
    5: kpiRow('Finalizate', { v: kpi.done, s: S.kpiValue }),
    6: kpiRow('Grad de finalizare', { f: 'IF(B4=0,0,B5/B4)', v: kpi.rate, s: S.percent }),
    7: kpiRow('Întârziate', { v: kpi.overdue, s: kpi.overdue ? S.late : S.kpiValue }),
    8: kpiRow('Puncte totale', { v: kpi.points, s: S.kpiValue }),
    ...table(L.status, ['Status', 'Sarcini'], report.byStatus, c => (c === 0 ? S.text : S.num)),
    [L.status.last + 1]: [{ v: 'Total', s: S.kpiLabel },
      { f: `SUM(B${L.status.first}:B${L.status.last})`, v: kpi.total, s: S.total }],
    ...table(L.type, ['Tip', 'Sarcini'], report.byType, c => (c === 0 ? S.text : S.num)),
    ...table(L.user, ['Responsabil', 'Sarcini', 'Gata', 'Puncte active'], report.byUser, c => (c === 0 ? S.text : S.num)),
  };
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>
<sheetFormatPr defaultRowHeight="20" customHeight="1"/>
${colsXml([24, 12, 10, 14, 3])}
${sheetDataXml(rows, { 1: 30 })}
<mergeCells count="1"><mergeCell ref="A1:D1"/></mergeCells>
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<drawing r:id="rId1"/>
</worksheet>`;
};

// ---------- графики ----------
const NS_C = 'http://schemas.openxmlformats.org/drawingml/2006/chart';
const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const SHEET = "'Statistică'";

const solid = rgb => `<a:solidFill><a:srgbClr val="${rgb}"/></a:solidFill>`;
const textPr = (size = 1000, color = '374151', bold = false) =>
  `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}"${bold ? ' b="1"' : ''}>${solid(color)}</a:defRPr></a:pPr><a:endParaRPr lang="ro-RO"/></a:p></c:txPr>`;
const titleXml = text =>
  `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1300" b="1">${solid('1F2937')}</a:defRPr></a:pPr><a:r><a:rPr lang="ro-RO" sz="1300" b="1">${solid('1F2937')}</a:rPr><a:t>${esc(text)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>`;

// Ссылки на ячейки + кэш значений (чтобы график был виден сразу при открытии)
const strRef = (range, values) =>
  `<c:strRef><c:f>${SHEET}!${range}</c:f><c:strCache><c:ptCount val="${values.length}"/>${values.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('')}</c:strCache></c:strRef>`;
const numRef = (range, values) =>
  `<c:numRef><c:f>${SHEET}!${range}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${values.length}"/>${values.map((v, i) => `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join('')}</c:numCache></c:numRef>`;

// Тонкая белая обводка между сегментами (зазор между цветами)
const pointXml = (i, rgb, bar = false) =>
  `<c:dPt><c:idx val="${i}"/>${bar ? '<c:invertIfNegative val="0"/>' : ''}<c:bubble3D val="0"/><c:spPr>${solid(rgb)}<a:ln w="19050">${solid('FFFFFF')}</a:ln></c:spPr></c:dPt>`;

const labelsXml = (pos = '') =>
  `<c:dLbls><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${textPr(1000, '1F2937', true)}${pos ? `<c:dLblPos val="${pos}"/>` : ''}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`;

const chartSpace = (title, plot, legend) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="${NS_C}" xmlns:a="${NS_A}" xmlns:r="${NS_R}">
<c:roundedCorners val="0"/>
<c:chart>${titleXml(title)}<c:plotArea><c:layout/>${plot}</c:plotArea>${legend ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${textPr(1000)}</c:legend>` : ''}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>
<c:spPr>${solid('FFFFFF')}<a:ln w="9525">${solid(COLORS.grid)}</a:ln></c:spPr>
${textPr(1000)}
</c:chartSpace>`;

const axesXml = (horizontal, step) => {
  const line = `<c:spPr><a:ln w="9525">${solid(COLORS.line)}</a:ln></c:spPr>`;
  return `<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="${horizontal ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${line}${textPr(1000)}<c:crossAx val="2"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
    + `<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? 'b' : 'l'}"/><c:majorGridlines><c:spPr><a:ln w="6350">${solid(COLORS.grid)}</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${textPr(900, '6B7280')}<c:crossAx val="1"/><c:crosses val="${horizontal ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/>${step ? `<c:majorUnit val="${step}"/>` : ''}</c:valAx>`;
};

// Кольцевая диаграмма: задачи по статусам
export const statusChartXml = report => {
  const { first, last } = statsLayout(report).status;
  const colors = [COLORS.blue, COLORS.orange, COLORS.aqua];
  const ser = `<c:ser><c:idx val="0"/><c:order val="0"/><c:tx>${strRef(`$B$${first - 1}`, ['Sarcini'])}</c:tx>`
    + report.byStatus.map((_, i) => pointXml(i, colors[i])).join('')
    + labelsXml()
    + `<c:cat>${strRef(`$A$${first}:$A$${last}`, report.byStatus.map(r => r[0]))}</c:cat>`
    + `<c:val>${numRef(`$B$${first}:$B$${last}`, report.byStatus.map(r => r[1]))}</c:val></c:ser>`;
  return chartSpace('Sarcini pe status',
    `<c:doughnutChart><c:varyColors val="1"/>${ser}<c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>`, true);
};

const barChartXml = ({ title, pos, data, colors, horizontal, valueCol = 'B', valueIdx = 1, seriesName, step }) => {
  const ser = `<c:ser><c:idx val="0"/><c:order val="0"/><c:tx>${strRef(`$${valueCol}$${pos.first - 1}`, [seriesName])}</c:tx>`
    + `<c:spPr>${solid(colors[0])}</c:spPr><c:invertIfNegative val="0"/>`
    + (colors.length > 1 ? data.map((_, i) => pointXml(i, colors[i % colors.length], true)).join('') : '')
    + labelsXml('outEnd')
    + `<c:cat>${strRef(`$A$${pos.first}:$A$${pos.last}`, data.map(r => r[0]))}</c:cat>`
    + `<c:val>${numRef(`$${valueCol}$${pos.first}:$${valueCol}$${pos.last}`, data.map(r => r[valueIdx]))}</c:val></c:ser>`;
  return chartSpace(title,
    `<c:barChart><c:barDir val="${horizontal ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="70"/><c:axId val="1"/><c:axId val="2"/></c:barChart>${axesXml(horizontal, step)}`,
    false);
};

// Столбцы: задачи по типу (цвет = тип, подписи на оси)
export const typeChartXml = report =>
  barChartXml({ title: 'Sarcini pe tip', pos: statsLayout(report).type, data: report.byType,
    colors: [COLORS.blue, COLORS.orange, COLORS.aqua], seriesName: 'Sarcini', step: 1 });

// Горизонтальные полосы: активная нагрузка (очки) на человека — одна серия, один цвет
export const userChartXml = report =>
  barChartXml({ title: 'Încărcare activă (puncte) pe responsabil', pos: statsLayout(report).user, data: report.byUser,
    colors: [COLORS.blue], horizontal: true, valueCol: 'D', valueIdx: 3, seriesName: 'Puncte active' });

// ---------- размещение графиков на листе ----------
const anchor = (id, [c1, r1, c2, r2]) =>
  `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${c1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${c2}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r2}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>`
  + `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${id + 1}" name="Grafic ${id}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>`
  + `<a:graphic><a:graphicData uri="${NS_C}"><c:chart xmlns:c="${NS_C}" xmlns:r="${NS_R}" r:id="rId${id}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;

// Позиции: [колонка, строка, колонка, строка] (с нуля)
export const CHART_POSITIONS = [[5, 3, 12, 21], [12, 3, 19, 21], [5, 22, 19, 40]];

export const drawingXml = count =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${NS_A}">${CHART_POSITIONS.slice(0, count).map((p, i) => anchor(i + 1, p)).join('')}</xdr:wsDr>`;

// ---------- служебные части пакета ----------
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const relsXml = rels =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`;

export const workbookXml = sheetNames =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}">
<bookViews><workbookView activeTab="0"/></bookViews>
<sheets>${sheetNames.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
<calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;

export const contentTypesXml = ({ sheets, charts }) => {
  const ct = 'application/vnd.openxmlformats-officedocument';
  const over = (part, type) => `<Override PartName="${part}" ContentType="${ct}.${type}"/>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
${over('/xl/workbook.xml', 'spreadsheetml.sheet.main+xml')}
${over('/xl/styles.xml', 'spreadsheetml.styles+xml')}
${Array.from({ length: sheets }, (_, i) => over(`/xl/worksheets/sheet${i + 1}.xml`, 'spreadsheetml.worksheet+xml')).join('')}
${over('/xl/drawings/drawing1.xml', 'drawing+xml')}
${Array.from({ length: charts }, (_, i) => over(`/xl/charts/chart${i + 1}.xml`, 'drawingml.chart+xml')).join('')}
</Types>`;
};
