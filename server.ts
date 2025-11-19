import 'dotenv/config';
import { createBot } from "./src/bot";
import { logger } from "./src/utils/logger";


const bootstrap = async () => {
  const bot = await createBot();
  await bot.launch();
  logger.info("BarcodeBot запущен и принимает файлы.");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
};

bootstrap().catch((error) => {
  logger.fatal({ err: error }, "Не удалось запустить бота");
  process.exit(1);
});

