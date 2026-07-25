import { Router } from "express";
import multer from "multer";
import { getStorageAdapter } from "../storage/index.js";

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();
const storage = await getStorageAdapter();

router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file provided" });
  try {
    const result = await storage.upload(req.file);
    res.status(201).json(result); // { url, key }
  } catch (err) {
    res.status(500).json({ error: "Upload failed", detail: err.message });
  }
});

export default router;
