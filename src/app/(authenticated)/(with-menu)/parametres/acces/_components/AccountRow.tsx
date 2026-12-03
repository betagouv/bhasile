import Link from "next/link";
import { ReactElement, ReactNode } from "react";

import { cn } from "@/app/utils/classname.util";
import { AccountStatus } from "@/types/agent.type";

export const AccountRow = ({
  account: { name, email, status },
  href,
  cells,
}: Props): ReactElement => {
  const isPending = status === "PENDING";

  return (
    <tr
      className={cn(
        "border-t border-default-grey h-12",
        isPending && "bg-alt-blue-france",
        status === "DEACTIVATED" && "bg-contrast-grey text-mention-grey"
      )}
    >
      <td className="text-left! py-0!">{name ?? "—"}</td>
      <td className="text-left! py-0!">{email}</td>
      {cells.map((cell, index) => (
        <td key={index} className="text-left! py-0!">
          {cell}
        </td>
      ))}
      <td className="py-0!">
        <span className="flex items-center justify-end gap-2">
          {isPending && (
            <Link href={href} className="fr-link font-bold">
              Examiner
            </Link>
          )}
          <Link
            className="fr-btn fr-btn--tertiary-no-outline fr-icon-arrow-right-line before:w-[20] before:h-[20]"
            title={`Voir le compte de ${name ?? email}`}
            href={href}
          />
        </span>
      </td>
    </tr>
  );
};

type Props = {
  account: { name: string | null; email: string; status: AccountStatus };
  href: string;
  cells: ReactNode[];
};
