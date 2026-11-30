"use client";

import Tag from "@codegouvfr/react-dsfr/Tag";
import { ReactElement } from "react";

import { useFilterNavigation } from "@/app/hooks/useFilterNavigation";
import { AccountStatus } from "@/types/agent.type";
import { AGENT_STATUS_LABELS } from "@/utils/agent.util";

export const AccountStatusTags = ({
  status,
  statusCounts,
}: Props): ReactElement => {
  const navigateWithFilter = useFilterNavigation();

  return (
    <ul
      className="flex flex-wrap items-center gap-2 list-none m-0 p-0 [&>li]:p-0"
      aria-label="Filtrer par statut"
    >
      {STATUSES.map((value) => (
        <li key={value}>
          <Tag
            small
            pressed={status === value}
            nativeButtonProps={{
              onClick: () =>
                navigateWithFilter("status", status === value ? [] : [value]),
            }}
          >
            {`${AGENT_STATUS_LABELS[value]} (${statusCounts[value]})`}
          </Tag>
        </li>
      ))}
    </ul>
  );
};

const STATUSES: AccountStatus[] = ["PENDING", "ACTIVATED", "DEACTIVATED"];

type Props = {
  status: AccountStatus | null;
  statusCounts: Record<AccountStatus, number>;
};
