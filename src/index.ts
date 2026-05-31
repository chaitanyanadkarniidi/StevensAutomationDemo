import "dotenv/config";
import express from "express";
import generateRouter from "./routes/generate.js";

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: "10mb" }));

// Mount all API routes under /api
app.use("/api", generateRouter);

// 404 fallthrough
app.use((_req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Stevens Automation API running on http://localhost:${PORT}`);
  console.log(`  POST http://localhost:${PORT}/api/generate-report`);
  console.log(`  GET  http://localhost:${PORT}/api/health`);
});

export default app;
