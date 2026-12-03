"use client";

import { ReactElement } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useUnassignedAccounts } from "@/hooks/useUnassignedAccounts";
import { FetchState } from "@/types/fetch-state.type";

export const AccountRefuseButton = ({
  accountId,
  accountLabel,
}: Props): ReactElement => {
  const { updateUnassignedAccount } = useUnassignedAccounts();
  const { getFetchState } = useFetchState();
  const { mutate: refuse } = useSaveMutation(SAVE_KEY, (id: number) =>
    updateUnassignedAccount(id, { status: "DEACTIVATED" })
  );

  return (
    <button
      type="button"
      className="fr-link font-bold"
      title={`Refuser l’accès de ${accountLabel}`}
      disabled={getFetchState(SAVE_KEY) === FetchState.LOADING}
      onClick={() => refuse(accountId)}
    >
      Refuser
    </button>
  );
};

const SAVE_KEY = "account-refuse-save";

type Props = {
  accountId: number;
  accountLabel: string;
};
