import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getAgent } from "@/app/api/agents/agent.service";
import {
  getPerimeters,
  getZoneOptions,
} from "@/app/api/perimeters/perimeter.service";
import {
  getAccountBackHref,
  SearchParams,
} from "@/app/utils/search-params.util";
import { parseId } from "@/app/utils/string.util";
import { canManageAgents } from "@/lib/casl";
import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";

import { AccessRightsNotice } from "../_components/AccessRightsNotice";
import { AccountDetail } from "../_components/AccountDetail";
import { AccountHeader } from "../_components/AccountHeader";

export default async function AccesCompte({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const id = parseId((await params).id);
  const agent = id === null ? null : await getAgent(id);
  if (!agent) {
    notFound();
  }
  const [perimeters, zones] = await Promise.all([
    getPerimeters(),
    getZoneOptions(),
  ]);

  return (
    <div className="h-full w-full flex flex-col">
      <AccountHeader
        title={agent.name ?? agent.email}
        subtitle={agent.name ? agent.email : undefined}
        badge={agent.perimeter?.name}
        backHref={getAccountBackHref(
          await searchParams,
          ACCESS_MANAGEMENT_PAGE
        )}
      />
      <div className="p-6 flex flex-col gap-4">
        <AccessRightsNotice />
        <AccountDetail agent={agent} perimeters={perimeters} zones={zones} />
      </div>
    </div>
  );
}
