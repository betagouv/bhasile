import { findDepartements } from "@/app/api/departements/departement.repository";
import { toYearKey } from "@/app/utils/date.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { formatPlural, pluralize } from "@/app/utils/string.util";
import { ImportFile, ImportPreview, ImportResult } from "@/types/import.type";
import { buildDepartementNumeroByName } from "@/utils-server/departement-name.server.util";
import { assertImportable } from "@/utils-server/import.server.util";
import { archiveImportFile } from "@/utils-server/import-archive.server.util";

import { findRmus, saveRmuImport } from "./rmu-import.repository";
import {
  describeRmuChanges,
  formatRmuPeriod,
  getRmuPeriod,
  validateRmuBlocks,
} from "./rmu-import.util";
import { loadRmuFile } from "./rmu-xlsx.util";

export const previewRmuImport = async (
  file: ImportFile
): Promise<ImportPreview> => {
  const { errors, departementCount, ...validation } =
    await analyzeRmuFile(file);
  const { rmus } = validation;
  const changes =
    errors.length === 0
      ? describeRmuChanges({
          ...validation,
          existingRmus: await findRmus(
            rmus.map(({ departementNumero }) => departementNumero),
            rmus.map(({ date }) => date)
          ),
        })
      : [];
  return {
    summary: `${formatPlural(departementCount, "département")} dans le fichier`,
    changes,
    errors,
  };
};

export const applyRmuImport = async (
  file: ImportFile
): Promise<ImportResult> => {
  const { rmus, departements, errors } = await analyzeRmuFile(file);
  assertImportable(errors);
  const period = getRmuPeriod(rmus);

  await archiveImportFile(file, `rmu/${toYearKey(period.last)}`);
  await saveRmuImport(rmus);

  return {
    summary: `${formatPlural(rmus.length, "relevé")} ${pluralize(rmus.length, "mensuel")} ${pluralize(rmus.length, "importé")} pour ${formatPlural(departements.length, "département")}, ${formatRmuPeriod(period)}.`,
  };
};

const analyzeRmuFile = async ({ buffer }: ImportFile) => {
  const blocks = loadRmuFile(buffer);
  const validation = validateRmuBlocks(
    blocks,
    buildDepartementNumeroByName(await findDepartements())
  );
  if (validation.errors.length === 0 && validation.rmus.length === 0) {
    throw new DomainError(
      "Le fichier ne contient aucune donnée de département"
    );
  }
  return { ...validation, departementCount: blocks.length };
};
