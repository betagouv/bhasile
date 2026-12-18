import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getZoneOptions } from "@/app/api/perimeters/perimeter.service";
import { getFirstParam, SearchParams } from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl/admin.ability";
import { OPERATEUR_ACCESS_PAGE, PENDING_ACCOUNTS_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../../_components/AccessRightsNotice";
import { AccountHeader } from "../../_components/AccountHeader";
import { OperateurAccountCreateForm } from "../../_components/OperateurAccountCreateForm";

export default async function AccesOperateurAjout({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const email = getFirstParam((await searchParams).email);
  const backHref = email ? PENDING_ACCOUNTS_PAGE : OPERATEUR_ACCESS_PAGE;
  const zones = await getZoneOptions();

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader
        title="Créer un compte « Opérateur »"
        backHref={backHref}
      />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <OperateurAccountCreateForm
          zones={zones}
          initialEmail={email}
          backHref={backHref}
        />
      </div>
    </div>
  );
}
