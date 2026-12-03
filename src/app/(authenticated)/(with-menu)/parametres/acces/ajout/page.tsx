import { notFound } from "next/navigation";
import { ReactElement } from "react";

import {
  getPerimeters,
  getZoneOptions,
} from "@/app/api/perimeters/perimeter.service";
import { canManageAgents } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../_components/AccessRightsNotice";
import { AccountCreateForm } from "../_components/AccountCreateForm";
import { AccountHeader } from "../_components/AccountHeader";

export default async function AccesAjout(): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const [perimeters, zones] = await Promise.all([
    getPerimeters(),
    getZoneOptions(),
  ]);

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader title="Créer un compte « Services de l’État »" />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <AccountCreateForm perimeters={perimeters} zones={zones} />
      </div>
    </div>
  );
}
