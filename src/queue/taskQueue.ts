import PQueue from "p-queue";

export const processingQueue = new PQueue({ concurrency: 1 });

export const enqueueTask = <T>(task: () => Promise<T>) => processingQueue.add(task);

