import { logger } from "../utils/logger";

type ChatId = number | string;

type SummaryCallback = (chatId: ChatId, count: number) => Promise<void>;

export class GroupingManager {
  private readonly counts = new Map<ChatId, number>();
  private readonly timers = new Map<ChatId, NodeJS.Timeout>();

  constructor(
    private readonly timeoutMs: number,
    private readonly summaryCallback: SummaryCallback,
  ) {}

  register(chatId: ChatId) {
    const nextCount = (this.counts.get(chatId) ?? 0) + 1;
    this.counts.set(chatId, nextCount);

    const existingTimer = this.timers.get(chatId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      void this.flush(chatId);
    }, this.timeoutMs);

    this.timers.set(chatId, timer);
  }

  private async flush(chatId: ChatId) {
    const count = this.counts.get(chatId);
    if (!count) return;

    this.counts.delete(chatId);
    const timer = this.timers.get(chatId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(chatId);
    }

    try {
      await this.summaryCallback(chatId, count);
    } catch (error) {
      logger.error({ err: error, chatId }, "Failed to send summary message");
    }
  }
}

