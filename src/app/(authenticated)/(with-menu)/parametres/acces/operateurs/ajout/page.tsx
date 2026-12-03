import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getZoneOptions } from "@/app/api/perimeters/perimeter.service";
import { canManageAgents } from "@/lib/casl";
import { OPERATEUR_ACCESS_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../../_components/AccessRightsNotice";
import { AccountHeader } from "../../_components/AccountHeader";
import { OperateurAccountCreateForm } from "../../_components/OperateurAccountCreateForm";

export default async function AccesOperateurAjout(): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const zones = await getZoneOptions();

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader
        title="Créer un compte « Opérateur »"
        backHref={OPERATEUR_ACCESS_PAGE}
      />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <OperateurAccountCreateForm zones={zones} />
      </div>
    </div>
  );
}
