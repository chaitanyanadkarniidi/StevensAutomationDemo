export interface DocumentEntry {
  document_name: string;
  error_in_proposal: string;
  correct_specification: string;
  source_document_name: string;
  source_document_url: string;
}

export interface ProjectReport {
  project_id: string;
  project_name: string;
  reviewer_name: string;
  date: string; // ISO 8601: "YYYY-MM-DD"
  documents: DocumentEntry[];
}

export interface GenerateResponse {
  success: boolean;
  filename: string;
  rows_generated: number;
  message?: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  details?: unknown;
}