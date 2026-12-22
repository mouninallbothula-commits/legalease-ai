import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { LegalDocumentRecord, ReportExportOptions } from '../src/types';

/**
 * Strips non-WinAnsi characters so pdf-lib standard fonts never throw encoding errors.
 */
function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, ' ');
}

function wrapLines(text: string, font: any, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizePdfText(text);
  const paragraphs = safe.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function generateTxtReport(
  doc: LegalDocumentRecord,
  options: ReportExportOptions
): Promise<Buffer> {
  const a = doc.analysis;
  const lines: string[] = [];
  const hr = '='.repeat(76);
  const sub = '-'.repeat(76);

  lines.push(hr);
  lines.push(`LEGALEASE AI — GROUNDED LEGAL ANALYSIS REPORT`);
  lines.push(hr);
  lines.push(`Document Title : ${doc.title}`);
  lines.push(`Source File    : ${doc.fileName} (${doc.format}, ${doc.pageCount} pages, ${doc.wordCount} words)`);
  lines.push(`Generated      : ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
  if (a) {
    lines.push(`Document Type  : ${a.documentType}`);
    lines.push(`Effective Date : ${a.effectiveDate}`);
    lines.push(`Governing Law  : ${a.governingLaw}`);
  }
  lines.push('');
  lines.push('DISCLAIMER: Informational plain-language interpretation only. Not legal advice.');
  lines.push('');

  if (options.includeExecutiveSummary && a) {
    lines.push(sub);
    lines.push('1. EXECUTIVE SUMMARY');
    lines.push(sub);
    lines.push(a.executiveSummary);
    lines.push('');
    lines.push(`Risk Overview: ${a.riskOverview}`);
    lines.push('');
    if (a.topConcerns.length > 0) {
      lines.push('Top Review Concerns:');
      for (const c of a.topConcerns) lines.push(`  - ${c}`);
      lines.push('');
    }
    if (a.parties.length > 0) {
      lines.push('Parties Identified:');
      for (const p of a.parties) {
        lines.push(`  - ${p.name} (${p.role}): ${p.description}`);
      }
      lines.push('');
    }
  }

  if (options.includeRiskClauses && a && a.clauses.length > 0) {
    lines.push(sub);
    lines.push('2. PLAIN-LANGUAGE CLAUSE & RISK ANALYSIS');
    lines.push(sub);
    for (const c of a.clauses) {
      lines.push(`[${c.riskLevel.toUpperCase()} RISK] ${c.clauseId} ${c.title} (Page ${c.pageNumber} | ${c.category})`);
      lines.push(`Plain Language : ${c.plainLanguage}`);
      lines.push(`Key Takeaway   : ${c.keyTakeaway}`);
      lines.push(`Action Step    : ${c.actionRequired}`);
      lines.push(`Source Excerpt : "${c.exactQuote}"`);
      lines.push('');
    }
  }

  if (options.includeObligations && a && a.obligations.length > 0) {
    lines.push(sub);
    lines.push('3. PARTY-WISE OBLIGATIONS');
    lines.push(sub);
    for (const o of a.obligations) {
      lines.push(`- [${o.priority}] ${o.party} (Page ${o.pageNumber}, ${o.clauseId}): ${o.obligation}`);
      lines.push(`  Condition: ${o.condition}`);
    }
    lines.push('');
  }

  if (options.includeDeadlines && a && a.deadlines.length > 0) {
    lines.push(sub);
    lines.push('4. DEADLINES & NOTICE TIMELINE');
    lines.push(sub);
    for (const d of a.deadlines) {
      lines.push(`- [${d.urgency} Urgency] ${d.label} — ${d.timeframe} (Page ${d.pageNumber}, ${d.clauseId})`);
      lines.push(`  Party: ${d.party} | Rule: ${d.dueDateOrRule}`);
      lines.push(`  Consequence: ${d.consequence}`);
    }
    lines.push('');
  }

  if (options.includeGlossary && a && a.glossary.length > 0) {
    lines.push(sub);
    lines.push('5. LEGAL TERMINOLOGY GLOSSARY');
    lines.push(sub);
    for (const g of a.glossary) {
      lines.push(`- ${g.term} (Page ${g.pageNumber}): ${g.definition}`);
      lines.push(`  In this document: ${g.contextInDocument}`);
    }
    lines.push('');
  }

  if (options.includeQaTranscript && doc.qaHistory.length > 0) {
    lines.push(sub);
    lines.push('6. GROUNDED Q&A TRANSCRIPT');
    lines.push(sub);
    for (const m of doc.qaHistory) {
      if (m.role === 'user') {
        lines.push(`Q: ${m.content}`);
      } else {
        const status = m.grounded ? 'GROUNDED' : `REFUSED (${m.confidenceLabel})`;
        lines.push(`A [${status}]: ${m.content}`);
        if (m.citations && m.citations.length > 0) {
          lines.push(`  Citations: ${m.citations.map((c) => `Page ${c.pageNumber} ${c.clauseId}`).join('; ')}`);
        }
        lines.push('');
      }
    }
  }

  if (options.includeEvaluation && doc.evaluationReport) {
    const ev = doc.evaluationReport;
    lines.push(sub);
    lines.push('7. GROUNDEDNESS & SAFETY EVALUATION');
    lines.push(sub);
    lines.push(`Passed: ${ev.passedCases}/${ev.totalCases} | Citation Coverage: ${ev.citationCoveragePct}% | Refusal Accuracy: ${ev.refusalAccuracyPct}%`);
    for (const r of ev.results) {
      lines.push(`- [${r.passed ? 'PASS' : 'FAIL'}] ${r.category}: ${r.prompt}`);
      lines.push(`  Notes: ${r.evaluatorNotes}`);
    }
    lines.push('');
  }

  return Buffer.from(lines.join('\n'), 'utf-8');
}

export async function generatePdfReport(
  doc: LegalDocumentRecord,
  options: ReportExportOptions
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;
  const navy = rgb(0.086, 0.176, 0.302);
  const ink = rgb(0.059, 0.09, 0.165);
  const muted = rgb(0.28, 0.33, 0.41);
  const lineGray = rgb(0.84, 0.87, 0.91);
  const highRed = rgb(0.725, 0.11, 0.11);
  const medAmber = rgb(0.706, 0.325, 0.035);
  const lowGreen = rgb(0.082, 0.502, 0.239);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 24) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  const drawTextBlock = (
    text: string,
    font: any,
    size: number,
    color = ink,
    lineHeight = size * 1.42,
    xOffset = 0
  ) => {
    const lines = wrapLines(text, font, size, contentWidth - xOffset);
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (line) {
        page.drawText(line, { x: margin + xOffset, y, size, font, color });
      }
      y -= lineHeight;
    }
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(34);
    y -= 8;
    page.drawLine({
      start: { x: margin, y: y + 10 },
      end: { x: pageWidth - margin, y: y + 10 },
      thickness: 0.75,
      color: lineGray,
    });
    page.drawText(sanitizePdfText(title), {
      x: margin,
      y: y - 6,
      size: 13,
      font: serifBold,
      color: navy,
    });
    y -= 24;
  };

  // Report Header
  page.drawText('LEGALEASE AI', { x: margin, y, size: 9, font: sansBold, color: navy });
  y -= 22;
  drawTextBlock(doc.title, serifBold, 20, ink, 25);
  y -= 2;
  drawTextBlock(
    `${doc.fileName} | ${doc.format} | ${doc.pageCount} pages | ${doc.wordCount.toLocaleString()} words | Generated ${new Date().toISOString().slice(0, 10)}`,
    sans,
    9,
    muted,
    13
  );
  y -= 6;
  drawTextBlock(
    'Informational analysis grounded in extracted source passages. Not formal legal advice.',
    sans,
    8.5,
    muted,
    12
  );
  y -= 6;

  const a = doc.analysis;
  if (options.includeExecutiveSummary && a) {
    drawSectionHeader('Executive Summary');
    drawTextBlock(`Document Type: ${a.documentType}  |  Effective Date: ${a.effectiveDate}`, sansBold, 9.5, muted, 14);
    drawTextBlock(`Governing Law: ${a.governingLaw}`, sans, 9.5, muted, 14);
    y -= 4;
    drawTextBlock(a.executiveSummary, sans, 10, ink, 14.5);
    y -= 4;
    drawTextBlock(`Risk Assessment: ${a.riskOverview}`, sans, 9.5, muted, 14);
    if (a.topConcerns.length > 0) {
      y -= 4;
      drawTextBlock('Key Concerns:', sansBold, 9.5, ink, 14);
      for (const concern of a.topConcerns) {
        drawTextBlock(`* ${concern}`, sans, 9.5, ink, 13.5, 10);
      }
    }
  }

  if (options.includeRiskClauses && a && a.clauses.length > 0) {
    drawSectionHeader('Plain-Language Clause & Risk Breakdown');
    for (const c of a.clauses) {
      ensureSpace(64);
      const rc = c.riskLevel === 'High' ? highRed : c.riskLevel === 'Medium' ? medAmber : lowGreen;
      drawTextBlock(
        `${c.clauseId} ${c.title}  (Page ${c.pageNumber} - ${c.category})`,
        sansBold,
        10,
        ink,
        14
      );
      drawTextBlock(`Risk Level: ${c.riskLevel} - ${c.riskReason}`, sansBold, 8.8, rc, 12.5, 8);
      drawTextBlock(c.plainLanguage, sans, 9.3, ink, 13.2, 8);
      drawTextBlock(`Recommended action: ${c.actionRequired}`, sans, 8.8, muted, 12.5, 8);
      y -= 6;
    }
  }

  if (options.includeObligations && a && a.obligations.length > 0) {
    drawSectionHeader('Party-Wise Obligations');
    for (const o of a.obligations) {
      ensureSpace(36);
      drawTextBlock(
        `[${o.priority}] ${o.party} (Page ${o.pageNumber}, ${o.clauseId}): ${o.obligation}`,
        sansBold,
        9.2,
        ink,
        13
      );
      drawTextBlock(`Condition: ${o.condition}`, sans, 8.8, muted, 12.2, 10);
      y -= 4;
    }
  }

  if (options.includeDeadlines && a && a.deadlines.length > 0) {
    drawSectionHeader('Key Deadlines & Notice Rules');
    for (const d of a.deadlines) {
      ensureSpace(40);
      const uc = d.urgency === 'High' ? highRed : d.urgency === 'Medium' ? medAmber : lowGreen;
      drawTextBlock(
        `${d.label} - ${d.timeframe} (Page ${d.pageNumber}, ${d.clauseId})`,
        sansBold,
        9.3,
        ink,
        13
      );
      drawTextBlock(`Urgency: ${d.urgency} | Owner: ${d.party} | Rule: ${d.dueDateOrRule}`, sans, 8.6, uc, 12.2, 10);
      drawTextBlock(`Consequence: ${d.consequence}`, sans, 8.6, muted, 12.2, 10);
      y -= 4;
    }
  }

  if (options.includeGlossary && a && a.glossary.length > 0) {
    drawSectionHeader('Legal Terminology Glossary');
    for (const g of a.glossary) {
      ensureSpace(32);
      drawTextBlock(`${g.term} (Page ${g.pageNumber})`, sansBold, 9.5, ink, 13);
      drawTextBlock(g.definition, sans, 9, ink, 12.6, 8);
      drawTextBlock(`In this document: ${g.contextInDocument}`, sans, 8.6, muted, 12, 8);
      y -= 4;
    }
  }

  if (options.includeQaTranscript && doc.qaHistory.length > 0) {
    drawSectionHeader('Grounded Q&A Transcript');
    for (const m of doc.qaHistory) {
      ensureSpace(36);
      if (m.role === 'user') {
        drawTextBlock(`Question: ${m.content}`, sansBold, 9.3, navy, 13);
      } else {
        const tag = m.grounded ? 'Grounded Answer' : `Refused (${m.confidenceLabel})`;
        drawTextBlock(`${tag}: ${m.content}`, sans, 9, ink, 12.8, 8);
        if (m.citations && m.citations.length > 0) {
          drawTextBlock(
            `Citations: ${m.citations.map((c) => `Page ${c.pageNumber} ${c.clauseId}`).join(', ')}`,
            sans,
            8.3,
            muted,
            11.8,
            8
          );
        }
        y -= 5;
      }
    }
  }

  if (options.includeEvaluation && doc.evaluationReport) {
    const ev = doc.evaluationReport;
    drawSectionHeader('Groundedness & Guardrail Evaluation');
    drawTextBlock(
      `Passed: ${ev.passedCases}/${ev.totalCases} | Citation Coverage: ${ev.citationCoveragePct}% | Refusal Accuracy: ${ev.refusalAccuracyPct}%`,
      sansBold,
      9.2,
      navy,
      13.5
    );
    for (const r of ev.results) {
      ensureSpace(30);
      drawTextBlock(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.category}: ${r.prompt}`, sansBold, 8.8, ink, 12.4);
      drawTextBlock(r.evaluatorNotes, sans, 8.4, muted, 11.8, 10);
      y -= 3;
    }
  }

  // Stamp footer page numbers on every page
  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i++) {
    const p = pdfDoc.getPage(i);
    p.drawText(`LegalEase AI Report  |  Page ${i + 1} of ${totalPages}`, {
      x: margin,
      y: 26,
      size: 8,
      font: sans,
      color: muted,
    });
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

export async function generateDocxReport(
  doc: LegalDocumentRecord,
  options: ReportExportOptions
): Promise<Buffer> {
  const children: Array<Paragraph | Table> = [];
  const a = doc.analysis;

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };

  children.push(
    new Paragraph({
      children: [new TextRun({ text: 'LEGALEASE AI', bold: true, color: '162D4D', size: 18 })],
      spacing: { after: 100 },
    }),
    new Paragraph({
      text: doc.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 100 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${doc.fileName}  |  ${doc.format}  |  ${doc.pageCount} pages  |  ${doc.wordCount.toLocaleString()} words  |  Generated ${new Date().toISOString().slice(0, 10)}`,
          color: '475569',
          size: 18,
        }),
      ],
      spacing: { after: 80 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Informational plain-language analysis grounded in extracted document passages. Not legal advice.',
          italics: true,
          color: '64748B',
          size: 18,
        }),
      ],
      spacing: { after: 220 },
    })
  );

  if (options.includeExecutiveSummary && a) {
    children.push(
      new Paragraph({ text: 'Executive Summary', heading: HeadingLevel.HEADING_1, spacing: { before: 200, after: 100 } }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Document Type: ', bold: true }),
          new TextRun(a.documentType),
          new TextRun({ text: '   |   Effective Date: ', bold: true }),
          new TextRun(a.effectiveDate),
        ],
        spacing: { after: 60 },
      }),
      new Paragraph({
        children: [new TextRun({ text: 'Governing Law: ', bold: true }), new TextRun(a.governingLaw)],
        spacing: { after: 120 },
      }),
      new Paragraph({ text: a.executiveSummary, spacing: { after: 120 } }),
      new Paragraph({
        children: [new TextRun({ text: 'Risk Overview: ', bold: true }), new TextRun(a.riskOverview)],
        spacing: { after: 120 },
      })
    );
    for (const concern of a.topConcerns) {
      children.push(new Paragraph({ text: concern, bullet: { level: 0 }, spacing: { after: 40 } }));
    }
  }

  if (options.includeRiskClauses && a && a.clauses.length > 0) {
    children.push(
      new Paragraph({
        text: 'Plain-Language Clause & Risk Analysis',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      })
    );
    for (const c of a.clauses) {
      children.push(
        new Paragraph({
          text: `${c.clauseId} ${c.title} (Page ${c.pageNumber} · ${c.riskLevel} Risk)`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 140, after: 60 },
        }),
        new Paragraph({ text: c.plainLanguage, spacing: { after: 60 } }),
        new Paragraph({
          children: [new TextRun({ text: 'Why flagged: ', bold: true }), new TextRun(c.riskReason)],
          spacing: { after: 40 },
        }),
        new Paragraph({
          children: [new TextRun({ text: 'Suggested action: ', bold: true }), new TextRun(c.actionRequired)],
          spacing: { after: 40 },
        }),
        new Paragraph({
          children: [new TextRun({ text: `Source excerpt: "${c.exactQuote}"`, italics: true, color: '475569' })],
          spacing: { after: 100 },
        })
      );
    }
  }

  if (options.includeObligations && a && a.obligations.length > 0) {
    children.push(
      new Paragraph({
        text: 'Party-Wise Obligations',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            tableHeader: true,
            children: ['Party', 'Obligation', 'Priority', 'Ref'].map(
              (h) =>
                new TableCell({
                  borders: cellBorder,
                  shading: { fill: 'EBF0F6' },
                  children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 18 })] })],
                })
            ),
          }),
          ...a.obligations.map(
            (o) =>
              new TableRow({
                children: [o.party, `${o.obligation} (${o.condition})`, o.priority, `p.${o.pageNumber} ${o.clauseId}`].map(
                  (val) =>
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: val, size: 18 })] })],
                    })
                ),
              })
          ),
        ],
      })
    );
  }

  if (options.includeDeadlines && a && a.deadlines.length > 0) {
    children.push(
      new Paragraph({
        text: 'Deadlines & Notice Timeline',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            tableHeader: true,
            children: ['Deadline', 'Timeframe', 'Owner', 'Consequence', 'Ref'].map(
              (h) =>
                new TableCell({
                  borders: cellBorder,
                  shading: { fill: 'EBF0F6' },
                  children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 18 })] })],
                })
            ),
          }),
          ...a.deadlines.map(
            (d) =>
              new TableRow({
                children: [
                  d.label,
                  d.timeframe,
                  d.party,
                  d.consequence,
                  `p.${d.pageNumber} ${d.clauseId}`,
                ].map(
                  (val) =>
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: val, size: 18 })] })],
                    })
                ),
              })
          ),
        ],
      })
    );
  }

  if (options.includeGlossary && a && a.glossary.length > 0) {
    children.push(
      new Paragraph({
        text: 'Legal Terminology Glossary',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      })
    );
    for (const g of a.glossary) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${g.term} (Page ${g.pageNumber}): `, bold: true }),
            new TextRun(g.definition),
          ],
          spacing: { after: 40 },
        }),
        new Paragraph({
          children: [new TextRun({ text: `Context: ${g.contextInDocument}`, italics: true, color: '475569' })],
          spacing: { after: 80 },
        })
      );
    }
  }

  if (options.includeQaTranscript && doc.qaHistory.length > 0) {
    children.push(
      new Paragraph({
        text: 'Grounded Q&A Transcript',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      })
    );
    for (const m of doc.qaHistory) {
      if (m.role === 'user') {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `Q: ${m.content}`, bold: true, color: '162D4D' })],
            spacing: { before: 100, after: 40 },
          })
        );
      } else {
        const citeStr = (m.citations ?? []).map((c) => `p.${c.pageNumber} ${c.clauseId}`).join(', ');
        children.push(
          new Paragraph({
            text: `A (${m.grounded ? 'Grounded' : m.confidenceLabel}): ${m.content}`,
            alignment: AlignmentType.LEFT,
            spacing: { after: 40 },
          })
        );
        if (citeStr) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: `Citations: ${citeStr}`, italics: true, color: '64748B', size: 18 })],
              spacing: { after: 80 },
            })
          );
        }
      }
    }
  }

  if (options.includeEvaluation && doc.evaluationReport) {
    const ev = doc.evaluationReport;
    children.push(
      new Paragraph({
        text: 'Groundedness & Guardrail Evaluation',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `Passed ${ev.passedCases}/${ev.totalCases} test cases  |  Citation coverage: ${ev.citationCoveragePct}%  |  Refusal accuracy: ${ev.refusalAccuracyPct}%`,
            bold: true,
          }),
        ],
        spacing: { after: 100 },
      })
    );
    for (const r of ev.results) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `[${r.passed ? 'PASS' : 'FAIL'}] ${r.category}: `, bold: true }),
            new TextRun(r.prompt),
          ],
          spacing: { after: 40 },
        }),
        new Paragraph({
          children: [new TextRun({ text: r.evaluatorNotes, color: '475569', size: 18 })],
          spacing: { after: 80 },
        })
      );
    }
  }

  const wordDoc = new Document({
    sections: [{ children }],
  });

  return Buffer.from(await Packer.toBuffer(wordDoc));
}
