"use client";

import Badge from "@codegouvfr/react-dsfr/Badge";
import Link from "next/link";
import { ReactElement } from "react";

import { Pagination } from "@/app/components/common/Pagination";
import { ListTableHeadings } from "@/app/components/lists/ListTableHeadings";
import { cn } from "@/app/utils/classname.util";
import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import { AgentApiRead } from "@/types/agent.type";
import { ListColumn } from "@/types/ListColumn";
import { formatPerimeterAttachment } from "@/utils/perimeter.util";

export const AccountsTable = ({
  agents,
  totalAgents,
  ariaLabelledBy,
}: Props): ReactElement => (
  <div className="px-4 h-full">
    <ListTableHeadings ariaLabelledBy={ariaLabelledBy} columns={COLUMNS}>
      {agents.map((agent) => (
        <AccountRow key={agent.id} agent={agent} />
      ))}
    </ListTableHeadings>
    <div className="pt-4 flex justify-center items-center">
      <Pagination totalElements={totalAgents} />
    </div>
  </div>
);

const AccountRow = ({ agent }: { agent: AgentApiRead }): ReactElement => {
  const isPending = agent.status === "PENDING";
  const isDeactivated = agent.status === "DEACTIVATED";
  const href = `${ACCESS_MANAGEMENT_PAGE}/${agent.id}`;

  return (
    <tr
      className={cn(
        "border-t border-default-grey h-12",
        isPending && "bg-alt-blue-france",
        isDeactivated && "bg-contrast-grey text-mention-grey"
      )}
    >
      <td className="text-left! py-0!">
        <span className="flex items-center gap-2">
          {agent.name ?? "—"}
          {isDeactivated && (
            <Badge small noIcon>
              Désactivé
            </Badge>
          )}
        </span>
      </td>
      <td className="text-left! py-0!">{agent.email}</td>
      <td className="text-left! py-0!">
        {agent.perimeter ? formatPerimeterAttachment(agent.perimeter) : "—"}
      </td>
      <td className="py-0!">
        <span className="flex items-center justify-end gap-2">
          {isPending && (
            <Link href={href} className="fr-link font-bold">
              Examiner
            </Link>
          )}
          <Link
            className="fr-btn fr-btn--tertiary-no-outline fr-icon-arrow-right-line before:w-[20] before:h-[20]"
            title={`Voir le compte de ${agent.name ?? agent.email}`}
            href={href}
          />
        </span>
      </td>
    </tr>
  );
};

const COLUMNS: ListColumn[] = [
  { label: "Nom", column: "name", orderBy: true },
  { label: "Email", column: "email", orderBy: true },
  { label: "Rattachement", column: "perimeter", orderBy: true },
];

type Props = {
  agents: AgentApiRead[];
  totalAgents: number;
  ariaLabelledBy: string;
};
