import ExcelJS from "exceljs";
import path from "path";
import fs from "fs";
import type { ValidatedProjectReport } from "../validators/schema.js";
import { parseReportDate, mapDocumentRow, normalizeUrl } from "../mappers/projectMapper.js";

// ─── Style constants ────────────────────────────────────────────────────────

const TITLE_FONT: Partial<ExcelJS.Font> = { bold: true, size: 14 };
const HEADER_FONT: Partial<ExcelJS.Font> = { bold: true };
const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFD9E1F2" }, // light blue, matches standard Stevens branding
};
const TABLE_HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF1F3864" }, // dark navy
};
const TABLE_HEADER_FONT: Partial<ExcelJS.Font> = {
  bold: true,
  color: { argb: "FFFFFFFF" }, // white text
  size: 11,
};
const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
};
const DATE_FORMAT = "mm/dd/yyyy";

// Column widths (in characters) matching the template layout
const COLUMN_WIDTHS = [20, 30, 50, 35, 45];

// ─── Column header definitions ──────────────────────────────────────────────

const PROJECT_HEADERS = ["Project ID", "Project Name", "Reviewer Name", "Date"];

const DOCUMENT_HEADERS = [
  "Document Name",
  "Error In the Proposal",
  "Correct Specifications In the Rules/Regulation Document",
  "Source Document Name for Rules/Regulations",
  "Source Document URL or Location for Rules/Regulations",
];

// ─── Main generator ─────────────────────────────────────────────────────────

/**
 * Generates a filled Stevens Document Assessment XLSX from validated report data.
 * Returns the absolute path of the written file.
 */
export async function generateSpreadsheet(
  report: ValidatedProjectReport,
  outputDir: string
): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Stevens Automation API";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Sheet1");

  // Set column widths
  sheet.columns = COLUMN_WIDTHS.map((width) => ({ width }));

  // ── Row 1: Merged title ──────────────────────────────────────────────────
  const titleRow = sheet.addRow(["Stevens Document Assessment"]);
  sheet.mergeCells("A1:D1");
  const titleCell = titleRow.getCell(1);
  titleCell.font = TITLE_FONT;
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  titleRow.height = 24;

  // ── Row 2: Empty spacer ──────────────────────────────────────────────────
  sheet.addRow([]);

  // ── Row 3: Project metadata headers ─────────────────────────────────────
  const metaHeaderRow = sheet.addRow(PROJECT_HEADERS);
  metaHeaderRow.eachCell((cell, colNumber) => {
    if (colNumber <= PROJECT_HEADERS.length) {
      cell.font = HEADER_FONT;
      cell.fill = HEADER_FILL;
      cell.border = BORDER_THIN;
      cell.alignment = { wrapText: true, vertical: "middle" };
    }
  });
  metaHeaderRow.height = 20;

  // ── Row 4: Project metadata values ──────────────────────────────────────
  const projectDate = parseReportDate(report.date);
  const metaValueRow = sheet.addRow([
    report.project_id,
    report.project_name,
    report.reviewer_name,
    projectDate,
  ]);
  const dateCell = metaValueRow.getCell(4);
  dateCell.numFmt = DATE_FORMAT;
  metaValueRow.eachCell((cell, colNumber) => {
    if (colNumber <= PROJECT_HEADERS.length) {
      cell.border = BORDER_THIN;
      cell.alignment = { wrapText: true, vertical: "middle" };
    }
  });
  metaValueRow.height = 18;

  // ── Row 5: Empty spacer ──────────────────────────────────────────────────
  sheet.addRow([]);

  // ── Row 6: Document table headers ────────────────────────────────────────
  const tableHeaderRow = sheet.addRow(DOCUMENT_HEADERS);
  tableHeaderRow.eachCell((cell) => {
    cell.font = TABLE_HEADER_FONT;
    cell.fill = TABLE_HEADER_FILL;
    cell.border = BORDER_THIN;
    cell.alignment = { wrapText: true, vertical: "middle", horizontal: "center" };
  });
  tableHeaderRow.height = 40;

  // ── Rows 7+: One row per document ────────────────────────────────────────
  for (const doc of report.documents) {
    const rowValues = mapDocumentRow(doc);
    const dataRow = sheet.addRow(rowValues);

    dataRow.eachCell((cell) => {
      cell.border = BORDER_THIN;
      cell.alignment = { wrapText: true, vertical: "top" };
    });

    // Apply hyperlink to the URL cell (column E, index 5)
    const urlValue = rowValues[4];
    if (urlValue) {
      const urlCell = dataRow.getCell(5);
      const href = normalizeUrl(urlValue);
      urlCell.value = {
        text: urlValue,
        hyperlink: href,
      };
      urlCell.font = {
        color: { argb: "FF0563C1" },
        underline: true,
      };
    }

    dataRow.height = 30;
  }

  // ── Write file ────────────────────────────────────────────────────────────
  fs.mkdirSync(outputDir, { recursive: true });

  const safeId = report.project_id.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `assessment_${safeId}_${Date.now()}.xlsx`;
  const outputPath = path.join(outputDir, filename);

  await workbook.xlsx.writeFile(outputPath);
  return outputPath;
}
