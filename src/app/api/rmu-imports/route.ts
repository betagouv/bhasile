import { applyRmuImport } from "@/app/api/rmu-imports/rmu-import.service";
import { generateCockpitImportRoute } from "@/utils-server/cockpit-import-route.server.util";

export const POST = generateCockpitImportRoute(applyRmuImport);
