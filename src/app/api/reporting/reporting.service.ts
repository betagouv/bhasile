import { decimalToNumber } from "@/app/utils/decimal.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { Prisma } from "@/generated/prisma/client";
import {
  GlobalIndicatorsApiRead,
  GlobalIndicatorsApiWrite,
  SupportContactApiRead,
  SupportContactApiWrite,
} from "@/schemas/api/reporting.schema";

import {
  createGlobalIndicators,
  findLatestGlobalIndicators,
  findSupportContact,
  findSupportContacts,
  updateGlobalIndicators,
  updateSupportContact,
} from "./reporting.repository";

export const getGlobalIndicators =
  async (): Promise<GlobalIndicatorsApiRead> => {
    const globalIndicators = await findLatestGlobalIndicators();

    return {
      budgetAnnuel: decimalToNumber(globalIndicators?.budget_annuel),
      notePriseEnMain: globalIndicators?.note_prise_en_main ?? null,
      noteClarteInfos: globalIndicators?.note_clarte_infos ?? null,
      noteFaciliteUtilisation:
        globalIndicators?.note_facilite_utilisation ?? null,
      noteRobustesseTech: globalIndicators?.note_robustesse_tech ?? null,
      noteRemplacementExcel: globalIndicators?.note_remplacement_excel ?? null,
      noteGainTemps: globalIndicators?.note_gain_temps ?? null,
      noteAmeliorationPilotage:
        globalIndicators?.note_amelioration_pilotage ?? null,
    };
  };

export const saveGlobalIndicators = async (
  input: GlobalIndicatorsApiWrite
): Promise<void> => {
  const data = {
    budget_annuel: input.budgetAnnuel ?? null,
    note_prise_en_main: input.notePriseEnMain ?? null,
    note_clarte_infos: input.noteClarteInfos ?? null,
    note_facilite_utilisation: input.noteFaciliteUtilisation ?? null,
    note_robustesse_tech: input.noteRobustesseTech ?? null,
    note_remplacement_excel: input.noteRemplacementExcel ?? null,
    note_gain_temps: input.noteGainTemps ?? null,
    note_amelioration_pilotage: input.noteAmeliorationPilotage ?? null,
  } satisfies Required<
    Omit<Prisma.GlobalIndicatorsCreateInput, "id" | "created_at" | "updated_at">
  >;
  const globalIndicators = await findLatestGlobalIndicators();

  if (globalIndicators) {
    await updateGlobalIndicators(globalIndicators.id, data);
  } else {
    await createGlobalIndicators(data);
  }
};

export const getSupportContacts = async (): Promise<
  SupportContactApiRead[]
> => {
  const supportContacts = await findSupportContacts();

  return supportContacts.map((supportContact) => ({
    id: supportContact.id,
    month: supportContact.month,
    phoneCallsCount: supportContact.phone_calls_count,
    emailsCount: supportContact.emails_count,
    notes: supportContact.notes,
  }));
};

export const editSupportContact = async (
  id: number,
  input: SupportContactApiWrite
): Promise<void> => {
  if (!(await findSupportContact(id))) {
    throw supportContactNotFound();
  }
  await updateSupportContact(id, {
    phone_calls_count: input.phoneCallsCount ?? null,
    emails_count: input.emailsCount ?? null,
    notes: input.notes,
  });
};

export const supportContactNotFound = (): DomainError =>
  new DomainError("Mois de support introuvable", 404);
