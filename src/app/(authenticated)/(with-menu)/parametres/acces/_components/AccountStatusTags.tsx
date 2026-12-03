"use client";

import Tag from "@codegouvfr/react-dsfr/Tag";
import { ReactElement } from "react";

import { useFilterNavigation } from "@/app/hooks/useFilterNavigation";
import { ACCOUNT_STATUSES, AccountStatus } from "@/types/agent.type";
import { AGENT_STATUS_LABELS } from "@/utils/agent.util";

export const AccountStatusTags = ({
  status,
  statusCounts,
  labels = AGENT_STATUS_LABELS,
}: Props): ReactElement => {
  const navigateWithFilter = useFilterNavigation();

  return (
    <ul
      className="flex flex-wrap items-center gap-2 list-none m-0 p-0 [&>li]:p-0"
      aria-label="Filtrer par statut"
    >
      {ACCOUNT_STATUSES.filter((value) => labels[value]).map((value) => (
        <li key={value}>
          <Tag
            small
            pressed={status === value}
            nativeButtonProps={{
              onClick: () =>
                navigateWithFilter("status", status === value ? [] : [value]),
            }}
          >
            {`${labels[value]} (${statusCounts[value]})`}
          </Tag>
        </li>
      ))}
    </ul>
  );
};

type Props = {
  status: AccountStatus | null;
  statusCounts: Record<AccountStatus, number>;
  labels?: Partial<Record<AccountStatus, string>>;
};
