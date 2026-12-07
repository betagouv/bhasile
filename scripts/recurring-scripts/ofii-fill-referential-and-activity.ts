// Secours du cockpit admin (Import OFII) : même traitement, depuis un fichier sur S3
// Usage: yarn script ofii-fill-referential-and-activity <clef_s3_du_xlsx> [AAAA-MM]

import "dotenv/config";

import { applyOfiiImport } from "@/app/api/ofii-imports/ofii-import.service";

import { runImportFromS3 } from "../utils/import-from-s3";

runImportFromS3("OFII", applyOfiiImport);
