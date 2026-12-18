import { notFound } from "next/navigation";
import { ReactElement } from "react";

import {
  getPerimeters,
  getZoneOptions,
} from "@/app/api/perimeters/perimeter.service";
import { getFirstParam, SearchParams } from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl/admin.ability";
import {
  ACCESS_MANAGEMENT_PAGE,
  PENDING_ACCOUNTS_PAGE,
} from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../_components/AccessRightsNotice";
import { AccountCreateForm } from "../_components/AccountCreateForm";
import { AccountHeader } from "../_components/AccountHeader";

export default async function AccesAjout({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const email = getFirstParam((await searchParams).email);
  const backHref = email ? PENDING_ACCOUNTS_PAGE : ACCESS_MANAGEMENT_PAGE;
  const [perimeters, zones] = await Promise.all([
    getPerimeters(),
    getZoneOptions(),
  ]);

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader
        title="Créer un compte « Services de l’État »"
        backHref={backHref}
      />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <AccountCreateForm
          perimeters={perimeters}
          zones={zones}
          initialEmail={email}
          backHref={backHref}
        />
      </div>
    </div>
  );
}
