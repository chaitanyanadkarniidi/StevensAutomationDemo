import { z } from "zod";

const DocumentEntrySchema = z.object({
  document_name: z.string().min(1, "document_name is required"),
  error_in_proposal: z.string().default(""),
  correct_specification: z.string().default(""),
  source_document_name: z.string().default(""),
  source_document_url: z.string().default(""),
});

export const ProjectReportSchema = z.object({
  project_id: z.string().min(1, "project_id is required"),
  project_name: z.string().min(1, "project_name is required"),
  reviewer_name: z.string().min(1, "reviewer_name is required"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD format"),
  documents: z
    .array(DocumentEntrySchema)
    .min(1, "documents must contain at least one entry"),
});

export type ValidatedProjectReport = z.infer<typeof ProjectReportSchema>;
