import { NextResponse } from "next/server";

import { SPREADSHEET_MIME_TYPES } from "@/constants";
import { importMonthSchema } from "@/schemas/api/import.schema";
import { ImportFile } from "@/types/import.type";

import { cockpitAdminRoute } from "./cockpit-route.server.util";
import { readUploadedFile } from "./upload.server.util";

export const generateCockpitImportRoute = (
  processImportFile: (file: ImportFile) => Promise<unknown>
) =>
  cockpitAdminRoute(async (request: Request): Promise<NextResponse> => {
    const { buffer, fileName, fields } = await readUploadedFile(
      request,
      SPREADSHEET_MIME_TYPES
    );
    const month = importMonthSchema.parse(fields.month ?? null);
    const file = { buffer, fileName, month };
    return NextResponse.json(await processImportFile(file));
  });
