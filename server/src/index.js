import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "path";

import templatesRouter from "./routes/templates.js";
import projectsRouter from "./routes/projects.js";
import uploadRouter from "./routes/upload.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" })); // canvas JSON payloads can get sizeable
app.use("/uploads", express.static(path.resolve("uploads"))); // only used by LocalStorageAdapter

app.use("/api/templates", templatesRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/upload", uploadRouter);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on :${PORT}`));
  })
  .catch((err) => {
    console.error("Mongo connection failed:", err.message);
    process.exit(1);
  });
