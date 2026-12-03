"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import Input from "@codegouvfr/react-dsfr/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ReactElement } from "react";
import { useController, useForm } from "react-hook-form";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useAgentPerimeter } from "@/hooks/useAgentPerimeter";
import { useAgents } from "@/hooks/useAgents";
import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import {
  agentFormSchema,
  AgentFormValues,
} from "@/schemas/forms/base/agent.schema";
import { PerimeterApiRead, ZoneOption } from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";

import { AccessFields } from "./AccessFields";
import { AccountSection } from "./AccountSection";
import {
  PerimeterCreateModal,
  perimeterCreateModal,
} from "./PerimeterCreateModal";

export const AccountCreateForm = ({
  perimeters,
  zones,
}: Props): ReactElement => {
  const router = useRouter();
  const { addAgent } = useAgents();
  const { getFetchState } = useFetchState();
  const { mutate: saveAgent } = useSaveMutation(ACCOUNT_SAVE_KEY, addAgent, {
    shouldRefresh: false,
  });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AgentFormValues>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: { email: "" },
  });
  const { field: perimeterField } = useController({
    control,
    name: "perimeterId",
  });
  const access = useAgentPerimeter({
    perimeters,
    zones,
    perimeterId: perimeterField.value,
    onChange: perimeterField.onChange,
    modal: perimeterCreateModal,
  });

  const submit = handleSubmit(async (values) => {
    if ((await saveAgent(values)) !== null) {
      router.push(ACCESS_MANAGEMENT_PAGE);
      router.refresh();
    }
  });

  return (
    <>
      <AccountSection>
        <form onSubmit={submit} noValidate>
          <h3 className="fr-h6 text-title-blue-france">Informations</h3>
          <Input
            label="Email"
            className="max-w-md"
            nativeInputProps={{ ...register("email"), type: "email" }}
            state={errors.email ? "error" : "default"}
            stateRelatedMessage={errors.email?.message}
          />
          <hr className="mt-2" />
          <h3 className="fr-h6 text-title-blue-france">Accès</h3>
          <AccessFields
            access={access}
            perimeterId={perimeterField.value}
            onChange={perimeterField.onChange}
            errorMessage={errors.perimeterId?.message}
          />
          <div className="flex justify-end gap-4 mt-8">
            <Button
              priority="secondary"
              linkProps={{ href: ACCESS_MANAGEMENT_PAGE }}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={getFetchState(ACCOUNT_SAVE_KEY) === FetchState.LOADING}
            >
              Créer le compte
            </Button>
          </div>
        </form>
      </AccountSection>
      {access.perimeterModal && (
        <PerimeterCreateModal {...access.perimeterModal} />
      )}
    </>
  );
};

const ACCOUNT_SAVE_KEY = "account-create-save";

type Props = {
  perimeters: PerimeterApiRead[];
  zones: ZoneOption[];
};
