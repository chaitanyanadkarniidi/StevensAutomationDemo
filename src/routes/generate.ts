import { Router, Request, Response } from "express";
import path from "path";
import fs from "fs";
import { ZodError } from "zod";
import { ProjectReportSchema } from "../validators/schema.js";
import { generateSpreadsheet } from "../services/spreadsheetService.js";
import type { GenerateResponse, ErrorResponse } from "../types/index.js";

const router = Router();

const OUTPUT_DIR = process.env.OUTPUT_DIR
  ? path.resolve(process.env.OUTPUT_DIR)
  : path.resolve("output");

/**
 * POST /api/generate-report
 *
 * Accepts a ProjectReport JSON body, generates the Stevens Document Assessment
 * XLSX, and returns it as a file download.
 *
 * Set X-Return-Path: true header to receive a JSON response with the file path
 * instead of the binary download (useful for batch/pipeline callers).
 */
router.post("/generate-report", async (req: Request, res: Response) => {
  try {
    // Validate request body against schema
    const report = ProjectReportSchema.parse(req.body);

    // Generate the spreadsheet
    const outputPath = await generateSpreadsheet(report, OUTPUT_DIR);
    const filename = path.basename(outputPath);

    // If caller wants the path rather than a download, return JSON
    if (req.headers["x-return-path"] === "true") {
      const response: GenerateResponse = {
        success: true,
        filename,
        rows_generated: report.documents.length,
        message: `File written to ${outputPath}`,
      };
      return res.status(200).json(response);
    }

    // Default: stream the file back as a download then clean up
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    const fileStream = fs.createReadStream(outputPath);
    fileStream.pipe(res);
    fileStream.on("close", () => {
      // Remove temp file after streaming unless KEEP_OUTPUT is set
      if (process.env.KEEP_OUTPUT !== "true") {
        fs.unlink(outputPath, () => {});
      }
    });
  } catch (err) {
    if (err instanceof ZodError) {
      const body: ErrorResponse = {
        success: false,
        error: "Validation failed",
        details: err.flatten(),
      };
      return res.status(400).json(body);
    }

    console.error("[generate-report] Unexpected error:", err);
    const body: ErrorResponse = {
      success: false,
      error: "Internal server error",
    };
    res.status(500).json(body);
  }
});

/**
 * GET /api/health
 * Simple liveness check.
 */
router.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default router;
