// Secours du cockpit admin (Import RMU) : même traitement, depuis un fichier sur S3
// Usage: yarn script rmu-fill <clef_s3_du_xlsx>

import "dotenv/config";

import { applyRmuImport } from "@/app/api/rmu-imports/rmu-import.service";

import { runImportFromS3 } from "../utils/import-from-s3";

runImportFromS3("RMU", applyRmuImport);
