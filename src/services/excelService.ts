import path from "node:path";
import ExcelJS from "exceljs";
import XLSX from "xlsx";

import { UserFacingError } from "../utils/errors";

const SUPPORTED_EXTENSIONS = new Set([".xls", ".xlsx"]);

export class ExcelService {
  async readCodes(filePath: string) {
    try {
      const workbook = XLSX.readFile(filePath, { cellDates: false });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) {
        return [];
      }

      const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
        header: 1,
        defval: "",
      });

      const codes: string[] = [];
      rows.slice(1).forEach((row: (string | number | null | undefined)[]) => {
        const value = row[1];
        if (value === undefined || value === null) return;
        const normalized = String(value).trim();
        if (normalized) {
          codes.push(normalized);
        }
      });

      return codes;
    } catch (error) {
      throw new UserFacingError(
        `Failed to read Excel file: ${(error as Error).message}`,
        "Не удалось обработать файл. Проверьте формат и содержимое.",
      );
    }
  }

  async writeResultFile(article: string, barcode: string, codes: string[], destination: string) {
    const workbook = new ExcelJS.Workbook();
    const sheetName = article.slice(0, 31) || "result";
    const worksheet = workbook.addWorksheet(sheetName);

    worksheet.getColumn(1).width = 30;
    worksheet.getCell("A1").value = "коды";
    worksheet.getCell("A2").value = barcode;

    codes.forEach((code, index) => {
      worksheet.getCell(`A${index + 3}`).value = code;
    });

    await workbook.xlsx.writeFile(destination);
    return destination;
  }
}

export const isSupportedSpreadsheet = (fileName?: string | null) => {
  if (!fileName) return false;
  const ext = path.extname(fileName).toLowerCase();
  return SUPPORTED_EXTENSIONS.has(ext);
};

export const extractArticle = (fileName: string) => {
  const base = path.basename(fileName, path.extname(fileName)).trim();
  if (!base) return null;
  const [firstWord] = base.split(/\s+/);
  return firstWord?.trim() || null;
};

