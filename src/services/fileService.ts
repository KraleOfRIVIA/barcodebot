import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { appConfig } from "../config";
import { logger } from "../utils/logger";

export class FileService {
  constructor(
    private readonly tempDir = appConfig.tempDir,
    private readonly outputDir = appConfig.outputDir,
  ) {}

  async prepareDirectories() {
    await Promise.all([fs.mkdir(this.tempDir, { recursive: true }), fs.mkdir(this.outputDir, { recursive: true })]);
  }

  createTempPath(originalName: string) {
    const ext = path.extname(originalName) || ".tmp";
    return path.join(this.tempDir, `${Date.now()}-${randomUUID()}${ext}`);
  }

  createOutputPath(article: string) {
    const safeArticle = article.replace(/[^\w\d-]/g, "_");
    return path.join(this.outputDir, `codes_${safeArticle}.xlsx`);
  }

  async downloadFile(url: string, destination: string) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download file. Status ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(destination, buffer);
    return destination;
  }

  async deleteFile(filePath: string | null | undefined) {
    if (!filePath) return;
    try {
      await fs.unlink(filePath);
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err?.code !== "ENOENT") {
        logger.warn({ err, filePath }, "Failed to delete file");
      }
    }
  }
}

