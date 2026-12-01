"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { useRouter } from "next/navigation";
import { FormEvent, ReactElement, useState } from "react";

import { OperateurAutocomplete } from "@/app/components/forms/autocomplete/OperateurAutocomplete";
import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useOperateurAccess } from "@/hooks/useOperateurAccess";
import { useOperateurUsers } from "@/hooks/useOperateurUsers";
import { OPERATEUR_ACCESS_PAGE } from "@/lib/casl/pages";
import { operateurUserApiCreateSchema } from "@/schemas/api/operateur-user.schema";
import { ZoneOption } from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";

import { AccountFormActions } from "./AccountFormActions";
import { AccountSection } from "./AccountSection";
import { OperateurGrantsFields } from "./OperateurGrantsFields";

export const OperateurAccountCreateForm = ({
  zones,
  initialEmail,
  cancelHref,
}: Props): ReactElement => {
  const router = useRouter();
  const { addOperateurUser } = useOperateurUsers();
  const { getFetchState } = useFetchState();
  const { mutate: save } = useSaveMutation(SAVE_KEY, addOperateurUser, {
    shouldRefresh: false,
  });
  const access = useOperateurAccess(
    { operateur: { id: undefined, name: undefined }, grants: [] },
    zones
  );
  const [email, setEmail] = useState(initialEmail ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsed = operateurUserApiCreateSchema.safeParse({
      email,
      ...(access.toApiAccess() ?? { operateurId: undefined, grants: [] }),
    });
    if (!parsed.success) {
      setErrors(toErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    if (access.canSave && (await save(parsed.data)) !== null) {
      router.push(OPERATEUR_ACCESS_PAGE);
      router.refresh();
    }
  };

  return (
    <AccountSection>
      <form onSubmit={submit} noValidate>
        <h3 className="fr-h6 text-title-blue-france">Informations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
          <Input
            label="Email"
            nativeInputProps={{
              type: "email",
              value: email,
              readOnly: Boolean(initialEmail),
              onChange: (event) => setEmail(event.target.value),
            }}
            state={errors.email ? "error" : "default"}
            stateRelatedMessage={errors.email}
          />
          <OperateurAutocomplete
            operateurName={access.operateur.name}
            setOperateurName={access.setOperateurName}
            setOperateurId={access.setOperateurId}
            externalInvalid={Boolean(errors.operateurId)}
            externalError={errors.operateurId}
          />
        </div>
        <hr className="mt-2" />
        <h3 className="fr-h6 text-title-blue-france">Gestion des accès</h3>
        <OperateurGrantsFields
          access={access}
          zones={zones}
          error={errors.grants}
        />
        <AccountFormActions
          cancelHref={cancelHref}
          disabled={
            getFetchState(SAVE_KEY) === FetchState.LOADING ||
            Boolean(access.conflict) ||
            access.hasPendingGrant
          }
        />
      </form>
    </AccountSection>
  );
};

const toErrors = (issues: { path: PropertyKey[]; message: string }[]): Errors =>
  Object.fromEntries(
    issues.map(({ path, message }) => [String(path[0]), message])
  );

const SAVE_KEY = "operateur-account-create-save";

type Errors = Partial<Record<"email" | "operateurId" | "grants", string>>;

type Props = {
  zones: ZoneOption[];
  initialEmail: string | null;
  cancelHref: string;
};
