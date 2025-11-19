import type { Telegraf } from "telegraf";

import type { AppContext } from "../types/context";
import type { CatalogService } from "../services/catalogService";

export const registerCommandHandlers = (
  bot: Telegraf<AppContext>,
  catalogService: CatalogService,
) => {
  bot.start(async (ctx: AppContext) => {
    await ctx.reply(
      "Привет! Отправьте Excel-файл (.xlsx или .xls), где в столбце B перечислены коды.\n" +
        "Имя файла должно начинаться с артикула. Я найду штрихкод и верну готовый файл вида codes_<артикул>.xlsx",
    );
  });

  bot.help(async (ctx: AppContext) => {
    await ctx.reply(
      "Инструкция:\n" +
        "1. Название файла: <артикул> ... (пример: G0418 - заказ.xlsx)\n" +
        "2. Коды: столбец B, начиная со 2 строки.\n" +
        "3. Допустимые форматы: .xlsx или .xls\n" +
        "Отправьте один или несколько файлов подряд — я сообщу итоги после обработки.",
    );
  });

  bot.command("status", async (ctx: AppContext) => {
    const status = catalogService.getStatus();
    const lastLoaded = status.lastLoadedAt
      ? status.lastLoadedAt.toLocaleString()
      : "ещё не загружен";
    await ctx.reply(
      `Статус справочника:\n- Последняя загрузка: ${lastLoaded}\n- TTL кэша: ${
        status.cacheTtlSeconds / 3600
      } часов`,
    );
  });
};

