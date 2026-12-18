import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getOperateurUser } from "@/app/api/operateur-users/operateur-user.service";
import { getZoneOptions } from "@/app/api/perimeters/perimeter.service";
import { parseId } from "@/app/utils/string.util";
import { canManageAgents } from "@/lib/casl/admin.ability";
import { OPERATEUR_ACCESS_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../../_components/AccessRightsNotice";
import { AccountHeader } from "../../_components/AccountHeader";
import { OperateurAccountDetail } from "../../_components/OperateurAccountDetail";

export default async function AccesOperateurCompte({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const id = parseId((await params).id);
  const operateurUser = id === null ? null : await getOperateurUser(id);
  if (!operateurUser) {
    notFound();
  }
  const zones = await getZoneOptions();

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader
        title={operateurUser.name ?? operateurUser.email}
        subtitle={operateurUser.name ? operateurUser.email : undefined}
        badge={operateurUser.operateur.name}
        backHref={OPERATEUR_ACCESS_PAGE}
      />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <OperateurAccountDetail operateurUser={operateurUser} zones={zones} />
      </div>
    </div>
  );
}
