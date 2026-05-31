# Stevens Automation API

REST API that transforms project assessment JSON into a formatted Stevens Document Assessment XLSX file.

---

## Project Structure

```
stevens-automation-api/
├── src/
│   ├── index.ts                   # Express server entry point
│   ├── routes/
│   │   └── generate.ts            # POST /api/generate-report, GET /api/health
│   ├── services/
│   │   └── spreadsheetService.ts  # Core XLSX generation logic (ExcelJS)
│   ├── mappers/
│   │   └── projectMapper.ts       # Field mapping & URL normalization helpers
│   ├── validators/
│   │   └── schema.ts              # Zod input validation schema
│   └── types/
│       └── index.ts               # TypeScript interfaces
├── output/                        # Generated XLSX files (created at runtime)
├── Sample.json                    # Example input payload
├── SampleTemplate.xlsx            # Reference spreadsheet template
├── .env.example                   # Environment variable reference
├── package.json
└── tsconfig.json
```

---

## Field Mapping

| Spreadsheet Cell | JSON Field | Notes |
|---|---|---|
| A1 (merged A1:D1) | *(static)* | "Stevens Document Assessment" title |
| A3–D3 | *(static headers)* | Project ID / Project Name / Reviewer Name / Date |
| A4 | `project_id` | string |
| B4 | `project_name` | string |
| C4 | `reviewer_name` | string |
| D4 | `date` | ISO `YYYY-MM-DD` → Excel date cell (formatted `mm/dd/yyyy`) |
| A6–E6 | *(static headers)* | Document table column headers |
| A7+ | `documents[n].document_name` | One row per array entry |
| B7+ | `documents[n].error_in_proposal` | |
| C7+ | `documents[n].correct_specification` | |
| D7+ | `documents[n].source_document_name` | |
| E7+ | `documents[n].source_document_url` | Rendered as clickable hyperlink |

---

## Installation

Requires **Node.js 18+**.

```bash
npm install
```

---

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server listen port |
| `OUTPUT_DIR` | `output` | Directory for temporary XLSX files |
| `KEEP_OUTPUT` | `false` | Set `true` to keep files on disk after download |

---

## Running Locally

**Development (hot-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm start
```

Server starts at `http://localhost:3000`.

---

## API Reference

### `GET /api/health`

Liveness check.

**Response:**
```json
{ "status": "ok", "timestamp": "2026-05-29T00:00:00.000Z" }
```

---

### `POST /api/generate-report`

Accepts a project assessment JSON body and returns the generated XLSX as a file download.

**Request Headers:**
| Header | Value | Effect |
|---|---|---|
| `Content-Type` | `application/json` | Required |
| `X-Return-Path` | `true` | Returns JSON with file path instead of binary download |

**Request Body:**
```json
{
  "project_id": "1234-11",
  "project_name": "Test Project",
  "reviewer_name": "John Doe",
  "date": "2026-05-26",
  "documents": [
    {
      "document_name": "Test.pdf",
      "error_in_proposal": "The wall must be 3 feet.",
      "correct_specification": "According to law the wall must be 4 feet.",
      "source_document_name": "PACountyConstruction.pdf",
      "source_document_url": "www.test.com"
    },
    {
      "document_name": "AnotherDoc.pdf",
      "error_in_proposal": "...",
      "correct_specification": "...",
      "source_document_name": "...",
      "source_document_url": "..."
    }
  ]
}
```

**Success Response (download):**
- Status: `200`
- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Body: binary XLSX file

**Success Response (X-Return-Path: true):**
```json
{
  "success": true,
  "filename": "assessment_1234-11_1716998400000.xlsx",
  "rows_generated": 2,
  "message": "File written to /app/output/assessment_1234-11_1716998400000.xlsx"
}
```

**Validation Error (400):**
```json
{
  "success": false,
  "error": "Validation failed",
  "details": {
    "fieldErrors": {
      "date": ["date must be YYYY-MM-DD format"]
    },
    "formErrors": []
  }
}
```

---

## Example curl Commands

**Download the file directly:**
```bash
curl -X POST http://localhost:3000/api/generate-report \
  -H "Content-Type: application/json" \
  -d @Sample.json \
  --output assessment.xlsx
```

**Get file path (for server-side use):**
```bash
curl -X POST http://localhost:3000/api/generate-report \
  -H "Content-Type: application/json" \
  -H "X-Return-Path: true" \
  -d @Sample.json
```

---

## Batch Processing

For batch use, call the endpoint in a loop or extend the route to accept an array of reports. The `generateSpreadsheet` function in `src/services/spreadsheetService.ts` is stateless and safe to call concurrently.

Example batch script:
```bash
for f in reports/*.json; do
  curl -s -X POST http://localhost:3000/api/generate-report \
    -H "Content-Type: application/json" \
    -H "X-Return-Path: true" \
    -d @"$f"
done
```
