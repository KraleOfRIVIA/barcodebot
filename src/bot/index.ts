import { Telegraf, type MiddlewareFn } from "telegraf";
import LocalSession from "telegraf-session-local";

import { appConfig, validateConfig } from "../config";
import type { AppContext } from "../types/context";
import { createInitialSession } from "../types/session";
import { logger } from "../utils/logger";
import { FileService } from "../services/fileService";
import { CatalogService } from "../services/catalogService";
import { ExcelService } from "../services/excelService";
import { GroupingManager } from "../middlewares/groupingManager";
import { registerCommandHandlers } from "../handlers/commandHandlers";
import { registerDocumentHandler } from "../handlers/documentHandler";

export const createBot = async () => {
  validateConfig();

  const bot = new Telegraf<AppContext>(appConfig.botToken);
  const localSession = new LocalSession({ property: "session", storage: LocalSession.storageMemory });
  bot.use(localSession.middleware() as MiddlewareFn<AppContext>);

  const sessionInitializer: MiddlewareFn<AppContext> = async (ctx, next) => {
    if (!ctx.session || typeof ctx.session.processedTotal !== "number") {
      ctx.session = createInitialSession();
    }
    return next();
  };
  bot.use(sessionInitializer);

  const fileService = new FileService();
  await fileService.prepareDirectories();

  const catalogService = new CatalogService();
  const excelService = new ExcelService();
  const groupingManager = new GroupingManager(
    appConfig.groupingTimeoutMs,
    async (chatId, count) => {
      await bot.telegram.sendMessage(
        chatId,
        `Готово! Обработано ${count} файл${count > 1 ? "ов" : ""}.`,
      );
      logger.info({ chatId, count }, "Group processing summary sent");
    },
  );

  registerCommandHandlers(bot, catalogService);
  registerDocumentHandler(bot, {
    catalogService,
    excelService,
    fileService,
    groupingManager,
  });

  bot.catch((err: unknown, ctx: AppContext) => {
    logger.error({ err, chatId: ctx.chat?.id }, "Unhandled bot error");
  });

  return bot;
};