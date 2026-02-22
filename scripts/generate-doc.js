const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
  convertInchesToTwip,
  spacing,
} = require('docx');
const fs = require('fs');
const path = require('path');

const GREEN = '34d399';
const DARK = '0a0e17';
const SLATE = '1e293b';
const WHITE = 'f1f5f9';
const MUTED = '94a3b8';

const features = [
  { name: 'Dashboard',     desc: 'A real-time snapshot of your net worth, income, spending, and goals — all at a glance.' },
  { name: 'Transactions',  desc: 'Log and categorize every dollar in and out, with full history and instant search.' },
  { name: 'Accounts',      desc: 'Track all your bank accounts, credit cards, and loans in one unified view.' },
  { name: 'Budgets',       desc: 'Set monthly spending limits by category and see exactly how you\'re tracking.' },
  { name: 'Goals',         desc: 'Define savings targets — a house, a holiday, an emergency fund — and watch your progress.' },
  { name: 'Investments',   desc: 'Monitor your portfolio\'s performance, track gains and losses, and stay on top of market moves.' },
  { name: 'Properties',    desc: 'Manage real estate holdings, track equity, rental income, and cap rate.' },
  { name: 'Retirement',    desc: 'Project your retirement readiness with contribution tracking and withdrawal planning.' },
  { name: 'Tax Planner',   desc: 'Estimate your tax liability across years and plan smarter to keep more of what you earn.' },
];

const featureRows = features.map((f, i) =>
  new TableRow({
    children: [
      new TableCell({
        width: { size: 20, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.SOLID, color: i % 2 === 0 ? '1e293b' : '172032' },
        margins: { top: 120, bottom: 120, left: 160, right: 80 },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: f.name, bold: true, color: GREEN, size: 22, font: 'Calibri' }),
            ],
          }),
        ],
      }),
      new TableCell({
        width: { size: 80, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.SOLID, color: i % 2 === 0 ? '1e293b' : '172032' },
        margins: { top: 120, bottom: 120, left: 160, right: 160 },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: f.desc, color: 'cbd5e1', size: 22, font: 'Calibri' }),
            ],
          }),
        ],
      }),
    ],
  })
);

const doc = new Document({
  background: { color: DARK },
  sections: [
    {
      properties: {
        page: {
          margin: { top: convertInchesToTwip(0.9), bottom: convertInchesToTwip(0.9), left: convertInchesToTwip(1), right: convertInchesToTwip(1) },
        },
      },
      children: [
        // ── Logo / Name ──────────────────────────────────────
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({ text: 'VAULT', bold: true, size: 56, color: GREEN, font: 'Calibri', characterSpacing: 300 }),
            new TextRun({ text: '  FINANCE', bold: true, size: 56, color: WHITE, font: 'Calibri', characterSpacing: 300 }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
          children: [
            new TextRun({ text: 'Personal Financial Planner', size: 22, color: MUTED, font: 'Calibri', italics: true }),
          ],
        }),

        // ── Divider ──────────────────────────────────────────
        new Paragraph({
          border: { bottom: { color: GREEN, space: 1, style: BorderStyle.SINGLE, size: 6 } },
          spacing: { after: 400 },
          children: [],
        }),

        // ── About heading ────────────────────────────────────
        new Paragraph({
          spacing: { after: 160 },
          children: [
            new TextRun({ text: 'About', bold: true, size: 28, color: GREEN, font: 'Calibri' }),
          ],
        }),

        // ── Intro paragraph ──────────────────────────────────
        new Paragraph({
          spacing: { after: 480 },
          children: [
            new TextRun({
              text:
                'Vault Finance puts your entire financial life in one place. Whether you\'re tracking daily ' +
                'spending, growing your investments, paying down debt, or planning for the future — Vault gives ' +
                'you a clear, beautiful view of where you stand and where you\'re headed. It\'s your personal ' +
                'financial command center, built for people who take their money seriously.',
              size: 24,
              color: 'cbd5e1',
              font: 'Calibri',
            }),
          ],
        }),

        // ── Features heading ─────────────────────────────────
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({ text: 'Features', bold: true, size: 28, color: GREEN, font: 'Calibri' }),
          ],
        }),

        // ── Feature table ────────────────────────────────────
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: featureRows,
        }),

        // ── Footer ───────────────────────────────────────────
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 600 },
          border: { top: { color: '1e293b', space: 1, style: BorderStyle.SINGLE, size: 4 } },
          children: [
            new TextRun({ text: 'Vault Finance — Take control of your financial future.', size: 20, color: MUTED, font: 'Calibri', italics: true }),
          ],
        }),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  const outPath = path.join(__dirname, '..', 'VaultFinance.docx');
  fs.writeFileSync(outPath, buffer);
  console.log('✅ VaultFinance.docx generated at:', outPath);
});
