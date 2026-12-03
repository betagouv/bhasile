import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement } from "react";

import { AccountStatus } from "@/types/agent.type";

import { AccountStatusTags } from "./AccountStatusTags";

export const AccountActions = ({
  createHref,
  status,
  statusCounts,
}: Props): ReactElement => (
  <div className="flex flex-wrap items-center gap-4">
    <Button
      iconId="fr-icon-add-line"
      size="small"
      linkProps={{ href: createHref }}
    >
      Créer un compte
    </Button>
    <AccountStatusTags status={status} statusCounts={statusCounts} />
  </div>
);

type Props = {
  createHref: string;
  status: AccountStatus | null;
  statusCounts: Record<AccountStatus, number>;
};
