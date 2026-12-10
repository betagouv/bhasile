"use client";

import { ReactElement } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { usePendingAccounts } from "@/hooks/usePendingAccounts";
import { FetchState } from "@/types/fetch-state.type";

export const AccountRefuseButton = ({
  accountId,
  accountLabel,
}: Props): ReactElement => {
  const { updatePendingAccount } = usePendingAccounts();
  const { getFetchState } = useFetchState();
  const { mutate: refuse } = useSaveMutation(SAVE_KEY, (id: number) =>
    updatePendingAccount(id, { status: "DEACTIVATED" })
  );

  return (
    <button
      type="button"
      className="fr-link font-bold"
      title={`Désactiver le compte de ${accountLabel}`}
      disabled={getFetchState(SAVE_KEY) === FetchState.LOADING}
      onClick={() => refuse(accountId)}
    >
      Désactiver
    </button>
  );
};

const SAVE_KEY = "account-refuse-save";

type Props = {
  accountId: number;
  accountLabel: string;
};
