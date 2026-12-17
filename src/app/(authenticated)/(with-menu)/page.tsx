import { ReactElement, Suspense } from "react";

import { SearchParams } from "@/app/utils/search-params.util";
import { PageHeader } from "@/components/PageHeader";
import { isOperateurDashboardUser } from "@/lib/casl/dashboard.ability";
import { auth } from "@/lib/next-auth/auth";
import { SessionUser } from "@/types/global";
import { getFiltersFromSearchParams } from "@/utils/filters.util";

import { ActualisationsBlock } from "./_components/ActualisationsBlock";
import { AnnouncementsBlock } from "./_components/AnnouncementsBlock";
import { AnomaliesBlock } from "./_components/AnomaliesBlock";
import { BlockSkeleton } from "./_components/BlockSkeleton";
import {
  ACTUALISATIONS_BLOCK_HEADER,
  ANOMALIES_BLOCK_HEADER,
  INITIALISATIONS_ACTUALISATIONS_BLOCK_HEADER,
  RAPPELS_BLOCK_HEADER,
  TRANSFORMATIONS_BLOCK_HEADER,
} from "./_components/dashboardBlocks";
import { InitialisationsActualisationsBlock } from "./_components/InitialisationsActualisationsBlock";
import { RappelsBlock } from "./_components/RappelsBlock";
import { TransformationsBlock } from "./_components/TransformationsBlock";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  const session = await auth();
  const user = session?.user as SessionUser | undefined;
  const params = await searchParams;

  const title = `Bienvenue${user?.prenom ? ` ${user.prenom}` : ""}`;

  if (user && isOperateurDashboardUser(user)) {
    return (
      <>
        <PageHeader title={title} withFilters={false} />
        <div className="flex flex-col gap-3 max-w-7xl mx-auto p-3">
          <Suspense fallback={null}>
            <AnnouncementsBlock user={user} />
          </Suspense>
          <Suspense fallback={<BlockSkeleton {...ACTUALISATIONS_BLOCK_HEADER} />}>
            <ActualisationsBlock user={user} searchParams={params} />
          </Suspense>
          <Suspense fallback={<BlockSkeleton {...ANOMALIES_BLOCK_HEADER} />}>
            <AnomaliesBlock
              filters={getFiltersFromSearchParams({})}
              user={user}
              searchParams={params}
              canChooseGroup={false}
            />
          </Suspense>
        </div>
      </>
    );
  }

  const filters = getFiltersFromSearchParams(params);

  return (
    <>
      <PageHeader title={title} />
      <div className="flex flex-col gap-3 max-w-7xl mx-auto p-3">
        <Suspense fallback={null}>
          <AnnouncementsBlock user={user} />
        </Suspense>
        <Suspense
          fallback={
            <BlockSkeleton {...INITIALISATIONS_ACTUALISATIONS_BLOCK_HEADER} />
          }
        >
          <InitialisationsActualisationsBlock
            filters={filters}
            user={user}
            searchParams={params}
          />
        </Suspense>
        <Suspense
          fallback={<BlockSkeleton {...TRANSFORMATIONS_BLOCK_HEADER} />}
        >
          <TransformationsBlock
            filters={filters}
            user={user}
            searchParams={params}
          />
        </Suspense>
        <Suspense fallback={<BlockSkeleton {...RAPPELS_BLOCK_HEADER} />}>
          <RappelsBlock filters={filters} user={user} searchParams={params} />
        </Suspense>
        <Suspense fallback={<BlockSkeleton {...ANOMALIES_BLOCK_HEADER} />}>
          <AnomaliesBlock
            filters={filters}
            user={user}
            searchParams={params}
            canChooseGroup
          />
        </Suspense>
      </div>
    </>
  );
}
