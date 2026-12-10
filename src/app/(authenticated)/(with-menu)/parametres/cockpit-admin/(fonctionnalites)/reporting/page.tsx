import { ReactElement } from "react";

import {
  getGlobalIndicators,
  getSupportContacts,
} from "@/app/api/reporting/reporting.service";

import { GlobalIndicatorsForm } from "./_components/GlobalIndicatorsForm";
import { SupportContactsTable } from "./_components/SupportContactsTable";

export default async function CockpitAdminReporting(): Promise<ReactElement> {
  const [globalIndicators, supportContacts] = await Promise.all([
    getGlobalIndicators(),
    getSupportContacts(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <GlobalIndicatorsForm globalIndicators={globalIndicators} />
      <SupportContactsTable supportContacts={supportContacts} />
    </div>
  );
}
