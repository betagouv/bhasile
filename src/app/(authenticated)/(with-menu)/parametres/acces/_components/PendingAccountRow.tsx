import Link from "next/link";
import { ReactElement } from "react";

import { cn } from "@/app/utils/classname.util";
import { formatDate } from "@/app/utils/date.util";
import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
} from "@/lib/casl/pages";
import { PendingAccountApiRead } from "@/types/pending-account.type";

import { AccountRefuseButton } from "./AccountRefuseButton";

export const PendingAccountRow = ({
  account: { id, name, email, status, lastConnection },
}: Props): ReactElement => {
  const emailParam = `?email=${encodeURIComponent(email)}`;

  return (
    <tr
      className={cn(
        "border-t border-default-grey h-12",
        status === "PENDING" && "bg-alt-blue-france",
        status === "DEACTIVATED" && "bg-contrast-grey text-mention-grey"
      )}
    >
      <td className="text-left! py-0!">{name ?? "—"}</td>
      <td className="text-left! py-0!">{email}</td>
      <td className="text-left! py-0!">
        {lastConnection ? formatDate(lastConnection) : "—"}
      </td>
      <td className="text-left! py-0!">
        <span className="flex items-center gap-2">
          <Link
            href={`${ACCESS_MANAGEMENT_PAGE}/ajout${emailParam}`}
            className="fr-link fr-link--sm"
            title={`Affecter ${email} à un service de l’État`}
          >
            Agent
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href={`${OPERATEUR_ACCESS_PAGE}/ajout${emailParam}`}
            className="fr-link fr-link--sm"
            title={`Affecter ${email} à un opérateur`}
          >
            Opérateur
          </Link>
        </span>
      </td>
      <td className="py-0! text-right!">
        {status === "PENDING" && (
          <AccountRefuseButton accountId={id} accountLabel={name ?? email} />
        )}
      </td>
    </tr>
  );
};

type Props = {
  account: PendingAccountApiRead;
};
