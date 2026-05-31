import type { ValidatedProjectReport } from "../validators/schema.js";
import type { DocumentEntry } from "../types/index.js";

/**
 * Converts an ISO date string ("YYYY-MM-DD") to a JS Date object.
 * ExcelJS accepts Date objects for date-formatted cells.
 */
export function parseReportDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  // Use UTC noon to avoid timezone-shift rendering the wrong calendar date.
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

/**
 * Returns a sanitized document row, replacing null/undefined with empty string.
 */
export function mapDocumentRow(doc: DocumentEntry): string[] {
  return [
    doc.document_name ?? "",
    doc.error_in_proposal ?? "",
    doc.correct_specification ?? "",
    doc.source_document_name ?? "",
    doc.source_document_url ?? "",
  ];
}

/**
 * Normalizes a URL string for use as a hyperlink href.
 * Ensures the value starts with a valid scheme; falls back to https:// prefix.
 */
export function normalizeUrl(raw: string): string {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

export type { ValidatedProjectReport };
