// Builds the final report (.docx). Every table value comes from docs/report/numbers.json, which
// scripts/report_numbers.py writes from evaluation/results/*/summary.csv.
// Usage: node docs/report/make_report.js <out.docx> ["Author name, student ID"]
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType,
  BorderStyle, HeadingLevel, ImageRun, LevelFormat, PageNumber, Footer,
} = require('docx');

const HERE = __dirname;
const N = JSON.parse(fs.readFileSync(path.join(HERE, 'numbers.json'), 'utf8'));
const OUT = process.argv[2] || path.join(HERE, 'PlanB_Final_Report.docx');
const AUTHOR = process.argv[3] || '[Name], [Student ID]';
const FONT = 'Times New Roman';
const BLACK = '000000';
const W = 9026; // A4 text width with 1-inch margins (DXA)

// ---------- helpers ----------
const runsOf = text => text.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/).filter(Boolean).map(t =>
  t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), bold: true })
  : t.startsWith('`') ? new TextRun({ text: t.slice(1, -1), font: 'Courier New', size: 20 })
    : t.startsWith('_') && t.endsWith('_') && t.length > 2 ? new TextRun({ text: t.slice(1, -1), italics: true })
      : new TextRun(t));
const P = text => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 110, line: 264 }, children: runsOf(text) });
const ref = text => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 264 },
  indent: { left: 400, hanging: 400 }, children: runsOf(text) });
const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const bullet = t => new Paragraph({ alignment: AlignmentType.JUSTIFIED, numbering: { reference: 'bullets', level: 0 }, spacing: { after: 60, line: 276 }, children: runsOf(t) });
// "Table 3. ..." / "Figure 2. ...": the label is bold, the rest plain; centred. Table captions sit above the table.
const caption = t => {
  const m = t.match(/^((?:Table|Figure) \d+\.)\s*(.*)$/);
  const isTable = t.startsWith('Table');
  return new Paragraph({ alignment: AlignmentType.CENTER, keepNext: isTable,
    spacing: isTable ? { before: 160, after: 80 } : { before: 60, after: 240 },
    children: m ? [new TextRun({ text: m[1] + ' ', bold: true, size: 20 }), new TextRun({ text: m[2], size: 20 })]
      : [new TextRun({ text: t, size: 20 })] });
};

function figure(file, widthPx, heightPx, cap) {
  const data = fs.readFileSync(path.join(HERE, 'figures', file));
  return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120 }, keepNext: true,
    children: [new ImageRun({ type: 'png', data, transformation: { width: widthPx, height: heightPx },
      altText: { title: cap, description: cap, name: file } })] }), caption(cap)];
}

const border = { style: BorderStyle.SINGLE, size: 4, color: BLACK };
function table(widths, rows, { align = [], boldRow = -1 } = {}) {
  return new Table({
    alignment: AlignmentType.CENTER,
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, cantSplit: true, children: r.map((c, j) => new TableCell({
      width: { size: widths[j], type: WidthType.DXA },
      borders: { top: border, bottom: border, left: border, right: border },
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      shading: i === 0 ? { type: ShadingType.CLEAR, color: 'auto', fill: 'EDEDED' } : undefined,
      children: [new Paragraph({ keepNext: i < rows.length - 1, alignment: j > 0 && align[j] !== 'l' ? AlignmentType.CENTER : AlignmentType.LEFT,
        children: [new TextRun({ text: String(c ?? '–'), bold: i === 0 || i === boldRow, size: 19 })] })],
    })) })),
  });
}

const s = (o, ...keys) => keys.reduce((v, k) => (v == null ? v : v[k]), o);
const k = (x) => (x == null ? '–' : `${(x / 1000).toFixed(1)}k`);
const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);
const MN = { direct: 'Direct LLM', structured: 'LLM + rules', planb: 'PlanB', planb_xcheck: 'PlanB + cross-check',
  planb_gold: 'PlanB + correct request' };

// ---------- tables built from numbers.json ----------
function successTable(split, methods) {
  const head = ['Method', 'Replan 3B', 'Replan 550B', 'Setup 3B', 'Setup 550B', 'Edits 3B', 'Edits 550B'];
  const rows = [head];
  for (const m of methods) {
    rows.push([MN[m],
      s(N, split, '3b', 'replan', m, 'success'), s(N, split, '550b', 'replan', m, 'success'),
      s(N, split, '3b', 'trip', m, 'setup', 'success'), s(N, split, '550b', 'trip', m, 'setup', 'success'),
      s(N, split, '3b', 'trip', m, 'edit', 'success'), s(N, split, '550b', 'trip', m, 'edit', 'success')]);
  }
  return table([2306, 1120, 1120, 1120, 1120, 1120, 1120], rows, { boldRow: methods.indexOf('planb') + 1 });
}

function costTable() {
  const rows = [['Method', 'Exact cost 3B', 'Exact cost 550B', 'Tokens 3B', 'Tokens 550B', 'Latency 3B (CPU)', 'Latency 550B (API)']];
  for (const m of ['direct', 'structured', 'planb']) {
    rows.push([MN[m], s(N, 'dev', '3b', 'cost', m), s(N, 'dev', '550b', 'cost', m),
      k(s(N, 'dev', '3b', 'replan', m, 'tokens')), k(s(N, 'dev', '550b', 'replan', m, 'tokens')),
      `${Math.round(s(N, 'dev', '3b', 'replan', m, 'latency_s'))} s`, `${Math.round(s(N, 'dev', '550b', 'replan', m, 'latency_s'))} s`]);
  }
  return table([2306, 1120, 1120, 1120, 1120, 1120, 1120], rows, { boldRow: 3 });
}

function tripCostTable() {
  const rows = [['Method', 'Setup tokens 3B', 'Setup tokens 550B', 'Edit tokens 3B', 'Edit tokens 550B']];
  for (const m of ['direct', 'structured', 'planb']) {
    rows.push([MN[m], k(s(N, 'dev', '3b', 'trip', m, 'setup', 'tokens')), k(s(N, 'dev', '550b', 'trip', m, 'setup', 'tokens')),
      k(s(N, 'dev', '3b', 'trip', m, 'edit', 'tokens')), k(s(N, 'dev', '550b', 'trip', m, 'edit', 'tokens'))]);
  }
  return table([2826, 1550, 1550, 1550, 1550], rows, { boldRow: 3 });
}

function ablationTable() {
  const g = N.ablation.gold_dev;
  const name = { planb_gold: 'Full PlanB (correct event)', planb_gold_novalid: 'A1: no validator',
    planb_gold_norepair: 'A2: no local repair' };
  const rows = [['Variant (dev, 10 replanning cases)', 'Cases solved', 'Hard violations per plan', 'Activities deleted (8 solvable cases)']];
  for (const m of ['planb_gold', 'planb_gold_novalid', 'planb_gold_norepair']) {
    rows.push([name[m], g[m].success, g[m].violations.toFixed(2), String(Math.round(g[m].dropped * 8))]);
  }
  return table([3626, 1800, 1800, 1800], rows, { align: ['l'] });
}

module.exports = { N, P, ref, H1, H2, bullet, caption, figure, table, successTable, costTable, tripCostTable, ablationTable, s, MN, pct, k };

if (require.main === module) {
  const body = require('./report_body.js');
  const children = body.build(module.exports);
  const doc = new Document({
    creator: 'COMP7608 student', title: 'PlanB final report',
    styles: {
      default: { document: { run: { font: FONT, size: 22, color: BLACK } } },
      paragraphStyles: [
        { id: 'Title', name: 'Title', basedOn: 'Normal', run: { font: FONT, size: 32, bold: true, color: BLACK }, paragraph: { alignment: AlignmentType.CENTER, spacing: { after: 160, line: 300 }, keepNext: true } },
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 26, bold: true, color: BLACK }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 23, bold: true, color: BLACK }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 1 } },
      ],
    },
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] }] },
    sections: [{
      properties: { page: { margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }) },
      children: [
        new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun('PlanB: Splitting the Work Between an LLM and Code for Reliable Travel Planning and Replanning')] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: AUTHOR, size: 23 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: 'COMP7608 Large Language Models, Final Project Report, December 2026', size: 21 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 320 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BLACK, space: 8 } },
          children: [new TextRun({ text: 'Code: https://github.com/ShiYee01/PlanB-Travel-Copilot', size: 21 })] }),
        ...children,
      ],
    }],
  });
  Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
}
