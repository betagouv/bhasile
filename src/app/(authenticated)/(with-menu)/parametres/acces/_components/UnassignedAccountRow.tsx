import Tooltip from "@codegouvfr/react-dsfr/Tooltip";
import Link from "next/link";
import { ReactElement } from "react";

import { cn } from "@/app/utils/classname.util";
import { formatDate } from "@/app/utils/date.util";
import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
} from "@/lib/casl/pages";
import { UnassignedAccountApiRead } from "@/types/unassigned-account.type";

import { AccountRefuseButton } from "./AccountRefuseButton";

export const UnassignedAccountRow = ({
  account: { id, name, email, status, contactStructures, lastConnection },
}: Props): ReactElement => {
  const emailParam = `?email=${encodeURIComponent(email)}`;

  return (
    <tr
      className={cn(
        "border-t border-default-grey h-12",
        status === "DEACTIVATED" && "bg-contrast-grey text-mention-grey"
      )}
    >
      <td className="text-left! py-0!">{name ?? "—"}</td>
      <td className="text-left! py-0!">{email}</td>
      <td className="py-0!">
        {contactStructures.length > 0 && (
          <span className="flex justify-center">
            <Tooltip title={contactStructures.join(", ")}>
              <span
                className="block size-3 rounded-full bg-action-high-blue-france"
                aria-hidden="true"
              />
              <span className="fr-sr-only">Contact de structure</span>
            </Tooltip>
          </span>
        )}
      </td>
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
  account: UnassignedAccountApiRead;
};
