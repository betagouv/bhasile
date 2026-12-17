import { resolveFilters } from "@/app/api/filters/filters.service";
import {
  FINALISATION_FORM_SLUG,
  getActualisationFormSlug,
} from "@/app/api/forms/form.constants";
import { getActualisationYear } from "@/app/api/structures/actualisation.util";
import { startOfUtcDay } from "@/app/utils/date.util";
import { paginateWithTotal } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import { MIDDLE_PAGE_SIZE } from "@/constants";
import { getReadableStructureWhere } from "@/lib/casl";
import {
  InitialisationsActualisationsApiRead,
  OperateurActualisationsApiRead,
} from "@/types/dashboard.type";
import { Filters } from "@/types/filters.type";
import { SessionUser } from "@/types/global";
import { NO_FILTERS } from "@/utils/filters.util";

import {
  findDashboardStructures,
  findFormDefinitionDeadline,
} from "./initialisations-actualisations.repository";
import {
  buildDashboardRows,
  buildOperateurActualisationRows,
} from "./initialisations-actualisations.util";

export const getInitialisationsActualisations = async (
  filters: Filters,
  user: SessionUser | undefined,
  page: number
): Promise<InitialisationsActualisationsApiRead> => {
  const now = getNow();
  const year = getActualisationYear();

  const structures = await findDashboardStructures(
    getReadableStructureWhere(user)
  );

  const rows = buildDashboardRows(structures, {
    user,
    ...(await resolveFilters(filters)),
    year,
    now,
  });

  const [initialisationDefinition, actualisationDefinition] = await Promise.all(
    [
      findFormDefinitionDeadline(FINALISATION_FORM_SLUG),
      year === null
        ? Promise.resolve(null)
        : findFormDefinitionDeadline(getActualisationFormSlug(year)),
    ]
  );

  const { total, rows: pageRows } = paginateWithTotal(
    rows,
    page,
    MIDDLE_PAGE_SIZE
  );

  return {
    initialisationDeadline:
      initialisationDefinition?.deadline?.toISOString() ?? null,
    actualisationDeadline:
      actualisationDefinition?.deadline?.toISOString() ?? null,
    total,
    rows: pageRows,
  };
};

export const getOperateurActualisations = async (
  user: SessionUser,
  page: number
): Promise<OperateurActualisationsApiRead> => {
  const year = getActualisationYear();
  if (year === null) {
    return { deadline: null, isDeadlinePassed: false, total: 0, rows: [] };
  }

  const [structures, actualisationDefinition] = await Promise.all([
    findDashboardStructures(getReadableStructureWhere(user)),
    findFormDefinitionDeadline(getActualisationFormSlug(year)),
  ]);

  const now = getNow();
  const deadline = actualisationDefinition?.deadline ?? null;
  const rows = buildOperateurActualisationRows(structures, {
    ...NO_FILTERS,
    user,
    year,
    now,
  });

  const { total, rows: pageRows } = paginateWithTotal(
    rows,
    page,
    MIDDLE_PAGE_SIZE
  );

  return {
    deadline: deadline?.toISOString() ?? null,
    isDeadlinePassed: deadline !== null && deadline < startOfUtcDay(now),
    total,
    rows: pageRows,
  };
};
