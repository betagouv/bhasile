"use client";

import Badge from "@codegouvfr/react-dsfr/Badge";
import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { formatDate, formatDateTime } from "@/app/utils/date.util";
import { useFetchState } from "@/contexts/FetchStateContext";
import { ApiTokenName } from "@/generated/prisma/enums";
import { useApiTokens } from "@/hooks/useApiTokens";
import { useModalTarget } from "@/hooks/useModalTarget";
import {
  ApiTokenApiRead,
  ApiTokenSource,
} from "@/schemas/api/api-token.schema";
import { ApiTokenFormValues } from "@/schemas/forms/base/api-token.schema";
import { FetchState } from "@/types/fetch-state.type";

import {
  ApiTokenDeleteModal,
  apiTokenDeleteModal,
} from "./ApiTokenDeleteModal";
import { ApiTokenModal, apiTokenModal } from "./ApiTokenModal";

export const ApiTokenManager = ({ apiTokens }: Props): ReactElement => {
  const { saveApiToken, deleteApiToken } = useApiTokens();
  const { getFetchState } = useFetchState();
  const editModal = useModalTarget<ApiTokenApiRead>(apiTokenModal);
  const deleteModal = useModalTarget<ApiTokenApiRead>(apiTokenDeleteModal);

  const { mutate: save } = useSaveMutation(API_TOKEN_SAVE_KEY, saveApiToken);
  const { mutate: remove } = useSaveMutation(
    API_TOKEN_SAVE_KEY,
    deleteApiToken
  );
  const isSaving = getFetchState(API_TOKEN_SAVE_KEY) === FetchState.LOADING;

  const submitApiToken = async (
    name: ApiTokenName,
    values: ApiTokenFormValues
  ): Promise<boolean> => (await save(name, values)) !== null;

  const confirmDelete = async (name: ApiTokenName): Promise<boolean> =>
    (await remove(name)) !== null;

  return (
    <div className="flex flex-col gap-6">
      <p className="mb-0">
        Les tokens saisis ici sont chiffrés et ne sont plus jamais affichés.
        Chaque token est testé auprès du service avant d’être enregistré.
      </p>
      <ul className="list-none p-0 m-0 bg-white border border-default-grey rounded-[10px]">
        {apiTokens.map((apiToken) => (
          <li
            key={apiToken.name}
            className="flex items-center justify-between gap-4 px-6 py-4 border-b border-default-grey last:border-b-0"
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <span className="font-bold">{apiToken.label}</span>
                <Badge small severity={SOURCE_SEVERITIES[apiToken.source]}>
                  {SOURCE_LABELS[apiToken.source]}
                </Badge>
              </div>
              <span className="text-sm text-mention-grey">
                {getApiTokenDetails(apiToken)}
              </span>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                priority="tertiary no outline"
                size="small"
                iconId="fr-icon-edit-line"
                onClick={() => editModal.open(apiToken)}
              >
                Remplacer
              </Button>
              {apiToken.source === "database" && (
                <Button
                  priority="tertiary no outline"
                  size="small"
                  iconId="fr-icon-delete-line"
                  onClick={() => deleteModal.open(apiToken)}
                >
                  Supprimer
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ApiTokenModal
        apiToken={editModal.target}
        openCount={editModal.openCount}
        isSaving={isSaving}
        onSubmit={submitApiToken}
      />
      <ApiTokenDeleteModal
        apiToken={deleteModal.target}
        isSaving={isSaving}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

const API_TOKEN_SAVE_KEY = "api-token-save";

const SOURCE_LABELS: Record<ApiTokenSource, string> = {
  database: "Cockpit",
  environment: "Variable d’environnement",
  missing: "Absent",
};

const SOURCE_SEVERITIES = {
  database: "success",
  environment: "info",
  missing: "error",
} as const satisfies Record<ApiTokenSource, string>;

const getApiTokenDetails = ({
  last4,
  updatedAt,
  updatedByName,
  expiresAt,
}: ApiTokenApiRead): string =>
  [
    last4 && `•••• ${last4}`,
    updatedAt &&
      `mis à jour le ${formatDateTime(updatedAt)}${updatedByName ? ` par ${updatedByName}` : ""}`,
    expiresAt && `expire le ${formatDate(expiresAt)}`,
  ]
    .filter(Boolean)
    .join(" · ") || "Aucun token configuré";

type Props = {
  apiTokens: ApiTokenApiRead[];
};
