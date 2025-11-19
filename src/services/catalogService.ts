import ExcelJS from "exceljs";
import NodeCache from "node-cache";

import { appConfig } from "../config";
import { logger } from "../utils/logger";
import { UserFacingError } from "../utils/errors";

type CatalogMap = Map<string, string>;

export class CatalogService {
  private readonly cache = new NodeCache({ stdTTL: appConfig.cacheTtlSeconds });
  private readonly cacheKey = "catalog";
  private lastLoadedAt?: Date;

  constructor(private readonly catalogPath = appConfig.catalogPath) {}

  private normalize(article: string) {
    return article.trim().toUpperCase();
  }

  private async readCatalog(): Promise<CatalogMap> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.readFile(this.catalogPath);
    } catch (error) {
      logger.error({ err: error }, "Failed to read catalog file");
      throw new UserFacingError(
        "Failed to access catalog",
        "Временно недоступен справочник штрихкодов. Попробуйте позже.",
      );
    }

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new UserFacingError(
        "Catalog file is empty",
        "Справочник пуст. Обратитесь к администратору.",
      );
    }

    const map: CatalogMap = new Map();

    worksheet.eachRow((row: ExcelJS.Row, rowNumber: number) => {
      if (rowNumber === 1) return;
      const articleValue = row.getCell(1).value;
      const barcodeValue = row.getCell(6).value;

      if (!articleValue || !barcodeValue) {
        return;
      }

      const article = this.normalize(String(articleValue));
      const barcode = String(barcodeValue).trim();
      if (article && barcode) {
        map.set(article, barcode);
      }
    });

    this.lastLoadedAt = new Date();
    logger.info({ size: map.size }, "Catalog loaded");
    return map;
  }

  private async getCatalog(): Promise<CatalogMap> {
    let catalog = this.cache.get<CatalogMap>(this.cacheKey);
    if (!catalog) {
      catalog = await this.readCatalog();
      this.cache.set(this.cacheKey, catalog);
    } else {
      logger.info(
        { size: catalog.size, ttlSeconds: this.cache.getTtl(this.cacheKey) },
        "Serving catalog from cache",
      );
    }
    return catalog;
  }

  async getBarcode(article: string) {
    const catalog = await this.getCatalog();
    return catalog.get(this.normalize(article)) ?? null;
  }

  getStatus() {
    return {
      lastLoadedAt: this.lastLoadedAt,
      cacheTtlSeconds: appConfig.cacheTtlSeconds,
    };
  }
}

