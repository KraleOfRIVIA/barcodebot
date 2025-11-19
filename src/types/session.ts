export interface SessionData {
  processedTotal: number;
  lastCatalogRefresh?: string;
}

export const createInitialSession = (): SessionData => ({
  processedTotal: 0,
});

