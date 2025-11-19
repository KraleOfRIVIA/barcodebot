import pino from "pino";
import path from "node:path";
import fs from "node:fs";

const logDir = process.env.LOG_DIR ?? "logs";
const logFile = path.join(logDir, "bot.log");

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const isProduction = process.env.NODE_ENV === "production";
const logLevel = process.env.LOG_LEVEL ?? "info";

// Настройка потоков для логирования
const streams: pino.StreamEntry[] = [
  { stream: pino.destination({ dest: logFile, mkdir: true }), level: logLevel as pino.Level },
];

if (!isProduction) {
  const transport = pino.transport({
    target: "pino-pretty",
    options: {
      colorize: true,
      translateTime: "SYS:standard",
    },
  });
  streams.push({ stream: transport, level: logLevel as pino.Level });
}

export const logger = pino(
  {
    level: logLevel,
  },
  pino.multistream(streams),
);

