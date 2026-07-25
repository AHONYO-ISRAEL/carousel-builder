import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { StorageAdapter } from "./StorageAdapter.js";

const UPLOAD_DIR = path.resolve("uploads");

export class LocalStorageAdapter extends StorageAdapter {
  constructor() {
    super();
    // fire-and-forget dir creation; fine for a dev tool
    fs.mkdir(UPLOAD_DIR, { recursive: true }).catch(() => {});
  }

  async upload(file) {
    const ext = path.extname(file.originalname) || "";
    const filename = `${crypto.randomUUID()}${ext}`;
    await fs.writeFile(path.join(UPLOAD_DIR, filename), file.buffer);
    return {
      url: `/uploads/${filename}`, // served as a static route in index.js
      key: filename,
    };
  }

  async delete(key) {
    await fs.unlink(path.join(UPLOAD_DIR, key)).catch(() => {});
  }
}
