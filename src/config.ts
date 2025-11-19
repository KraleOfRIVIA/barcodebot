import path from "node:path";

const resolvePath = (value: string | undefined, fallback: string) =>
  path.isAbsolute(value ?? "") ? (value as string) : path.resolve(process.cwd(), value ?? fallback);

const hoursToSeconds = (hours: number) => Math.max(1, Math.floor(hours * 3600));

export const appConfig = {
  botToken: process.env.BOT_TOKEN ?? "",
  catalogPath: resolvePath(process.env.CATALOG_PATH, "справочник.xlsx"),
  tempDir: resolvePath(process.env.TEMP_DIR, "tmp"),
  outputDir: resolvePath(process.env.OUTPUT_DIR, "output"),
  groupingTimeoutMs: Number(process.env.GROUPING_TIMEOUT_MS ?? 3000),
  cacheTtlSeconds: hoursToSeconds(Number(process.env.CACHE_TTL_HOURS ?? 8)),
  maxFileRetentionMs: Number(process.env.FILE_RETENTION_MS ?? 5 * 60 * 1000),
};

export const validateConfig = () => {
  if (!appConfig.botToken) {
    throw new Error("BOT_TOKEN is not specified. Please set it in the environment.");
  }
};

