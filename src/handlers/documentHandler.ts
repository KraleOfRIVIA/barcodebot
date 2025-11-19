import path from "node:path";
import type { Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import type { Message } from "telegraf/types";

import type { AppContext } from "../types/context.js";
import { ExcelService, extractArticle, isSupportedSpreadsheet } from "../services/excelService.js";
import { CatalogService } from "../services/catalogService.js";
import { FileService } from "../services/fileService.js";
import { GroupingManager } from "../middlewares/groupingManager.js";
import { enqueueTask } from "../queue/taskQueue.js";
import { logger } from "../utils/logger.js";
import { isUserFacingError, UserFacingError } from "../utils/errors.js";

type DocumentHandlerDeps = {
  excelService: ExcelService;
  catalogService: CatalogService;
  fileService: FileService;
  groupingManager: GroupingManager;
};

const buildProcessingJob =
  (
    ctx: AppContext,
    deps: DocumentHandlerDeps,
    documentId: string,
    fileName: string,
    article: string,
    chatId: number | string,
  ) =>
  async () => {
    const { catalogService, excelService, fileService, groupingManager } = deps;

    let tempFilePath: string | null = null;
    let resultFilePath: string | null = null;

    try {
      const fileUrl = await ctx.telegram.getFileLink(documentId);
      tempFilePath = fileService.createTempPath(fileName);
      await fileService.downloadFile(fileUrl.toString(), tempFilePath);

      const codes = await excelService.readCodes(tempFilePath);
      if (codes.length === 0) {
        throw new UserFacingError(
          "No codes found",
          "В файле не найдено кодов в столбце B.",
        );
      }

      const barcode = await catalogService.getBarcode(article);
      if (!barcode) {
        throw new UserFacingError(
          "Article not found",
          `Артикул "${article}" не найден в справочнике.`,
        );
      }

      resultFilePath = fileService.createOutputPath(article);
      await excelService.writeResultFile(article, barcode, codes, resultFilePath);

      await ctx.replyWithDocument(
        {
          source: resultFilePath,
          filename: path.basename(resultFilePath),
        },
        { caption: `Артикул ${article}, штрихкод ${barcode}` },
      );

      groupingManager.register(chatId);
      ctx.session.processedTotal += 1;
    } catch (error) {
      logger.error({ err: error, chatId }, "Failed to process document");
      if (isUserFacingError(error)) {
        await ctx.reply(error.userMessage);
      } else {
        await ctx.reply(
          "Не удалось обработать файл. Проверьте формат и содержимое и попробуйте снова.",
        );
      }
    } finally {
      await Promise.all([
        fileService.deleteFile(tempFilePath),
        fileService.deleteFile(resultFilePath),
      ]);
    }
  };

export const registerDocumentHandler = (
  bot: Telegraf<AppContext>,
  deps: DocumentHandlerDeps,
) => {
  bot.on(message("document"), async (ctx: AppContext) => {
    const documentMessage = ctx.message as Message.DocumentMessage | undefined;
    const document = documentMessage?.document;
    if (!document) {
      await ctx.reply("Не удалось прочитать документ. Попробуйте снова.");
      return;
    }
    const fileName = document.file_name;
    const chatId = ctx.chat?.id;

    if (chatId === undefined) {
      await ctx.reply("Не удалось определить чат для ответа. Попробуйте снова.");
      return;
    }

    if (!isSupportedSpreadsheet(fileName)) {
      await ctx.reply("Пожалуйста, отправьте файл в формате .xlsx или .xls.");
      return;
    }

    const article = extractArticle(fileName!);
    if (!article) {
      await ctx.reply(
        "Не удалось определить артикул. Название файла должно начинаться с артикула до первого пробела.",
      );
      return;
    }

    await ctx.reply(`Принял файл ${fileName}, обрабатываю…`);

    enqueueTask(
      buildProcessingJob(ctx, deps, document.file_id, fileName!, article, chatId),
    );
  });

  bot.on(message("text"), async (ctx: AppContext) => {
    await ctx.reply("Отправьте Excel-файл (.xlsx или .xls) для обработки.");
  });
};

