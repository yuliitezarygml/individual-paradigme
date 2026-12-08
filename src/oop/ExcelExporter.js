// ===== ООП: экспорт в Excel =====
// Класс собирает файл .xlsx: берёт XML от чистых функций (functional/xlsx.js)
// и упаковывает его через ZipWriter. Сам XML не строит — только организует.
import { ZipWriter } from './ZipWriter.js';
import * as X from '../functional/xlsx.js';

export class ExcelExporter {
  static MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  #sheetNames = ['Sarcini', 'Statistică'];

  // report — результат buildReport() из functional/report.js
  build(report) {
    const charts = [X.statusChartXml(report), X.typeChartXml(report), X.userChartXml(report)];
    const zip = new ZipWriter()
      .add('[Content_Types].xml', X.contentTypesXml({ sheets: 2, charts: charts.length }))
      .add('_rels/.rels', X.relsXml([['rId1', 'officeDocument', 'xl/workbook.xml']]))
      .add('xl/workbook.xml', X.workbookXml(this.#sheetNames))
      .add('xl/_rels/workbook.xml.rels', X.relsXml([
        ['rId1', 'worksheet', 'worksheets/sheet1.xml'],
        ['rId2', 'worksheet', 'worksheets/sheet2.xml'],
        ['rId3', 'styles', 'styles.xml'],
      ]))
      .add('xl/styles.xml', X.stylesXml())
      .add('xl/worksheets/sheet1.xml', X.tasksSheetXml(report))
      .add('xl/worksheets/sheet2.xml', X.statsSheetXml(report))
      .add('xl/worksheets/_rels/sheet2.xml.rels', X.relsXml([['rId1', 'drawing', '../drawings/drawing1.xml']]))
      .add('xl/drawings/drawing1.xml', X.drawingXml(charts.length))
      .add('xl/drawings/_rels/drawing1.xml.rels',
        X.relsXml(charts.map((_, i) => [`rId${i + 1}`, 'chart', `../charts/chart${i + 1}.xml`])));
    charts.forEach((xml, i) => zip.add(`xl/charts/chart${i + 1}.xml`, xml));
    return zip;
  }

  toBlob(report) { return this.build(report).toBlob(ExcelExporter.MIME); }
  toBytes(report) { return this.build(report).toBytes(); }
}
