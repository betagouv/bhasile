"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import Input from "@codegouvfr/react-dsfr/Input";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ApiTokenName } from "@/generated/prisma/enums";
import { ApiTokenApiRead } from "@/schemas/api/api-token.schema";
import {
  apiTokenFormSchema,
  ApiTokenFormValues,
} from "@/schemas/forms/base/api-token.schema";

import { ApiTokenTutorial } from "./ApiTokenTutorial";

export const ApiTokenModal = ({
  apiToken,
  openCount,
  isSaving,
  errorMessage,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ApiTokenFormValues>({
    resolver: zodResolver(apiTokenFormSchema),
    defaultValues: EMPTY_API_TOKEN,
  });
  const [isValueVisible, setIsValueVisible] = useState(false);
  useEffect(() => {
    setIsValueVisible(false);
    reset({
      ...EMPTY_API_TOKEN,
      expiresAt: apiToken?.expiresAt?.slice(0, 10) ?? "",
    });
  }, [apiToken, openCount, reset]);

  const submit = handleSubmit(async (values) => {
    if (apiToken && (await onSubmit(apiToken.name, values))) {
      reset(EMPTY_API_TOKEN);
      apiTokenModal.close();
    }
  });

  return (
    <apiTokenModal.Component
      title={
        apiToken
          ? `${getApiTokenActionLabel(apiToken)} le token ${apiToken.label}`
          : ""
      }
      buttons={[
        { doClosesModal: true, children: "Annuler", type: "button" },
        {
          doClosesModal: false,
          children: "Tester et enregistrer",
          type: "button",
          disabled: isSaving,
          onClick: submit,
        },
      ]}
    >
      {apiToken && <ApiTokenTutorial name={apiToken.name} />}
      <Input
        label="Nouveau token"
        hintText="Le token actuel est remplacé dès l’enregistrement."
        nativeInputProps={{
          ...register("value"),
          type: isValueVisible ? "text" : "password",
          autoComplete: "off",
          spellCheck: false,
        }}
        addon={
          <Button
            type="button"
            priority="secondary"
            iconId={
              isValueVisible ? "fr-icon-eye-off-line" : "fr-icon-eye-line"
            }
            title={isValueVisible ? "Masquer le token" : "Afficher le token"}
            onClick={() => setIsValueVisible((isVisible) => !isVisible)}
          />
        }
        state={errors.value || errorMessage ? "error" : "default"}
        stateRelatedMessage={errors.value?.message ?? errorMessage}
      />
      <Input
        label="Date d’expiration (facultatif)"
        hintText="Date indiquée par le service lors de la création du token."
        nativeInputProps={{ ...register("expiresAt"), type: "date" }}
        state={errors.expiresAt ? "error" : "default"}
        stateRelatedMessage={errors.expiresAt?.message}
      />
    </apiTokenModal.Component>
  );
};

export const getApiTokenActionLabel = ({
  isConfigured,
}: ApiTokenApiRead): string => (isConfigured ? "Remplacer" : "Ajouter");

export const apiTokenModal = createModal({
  id: "api-token-modal",
  isOpenedByDefault: false,
});

const EMPTY_API_TOKEN: ApiTokenFormValues = {
  value: "",
  expiresAt: "",
};

type Props = {
  apiToken: ApiTokenApiRead | null;
  openCount: number;
  isSaving: boolean;
  errorMessage?: string;
  onSubmit: (
    name: ApiTokenName,
    values: ApiTokenFormValues
  ) => Promise<boolean>;
};
