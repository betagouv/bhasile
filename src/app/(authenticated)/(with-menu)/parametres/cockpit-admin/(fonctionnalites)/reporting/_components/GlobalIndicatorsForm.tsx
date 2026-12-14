"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import Input from "@codegouvfr/react-dsfr/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useState } from "react";
import { useForm } from "react-hook-form";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import {
  GlobalIndicatorsApiRead,
  NOTE_MAX,
} from "@/schemas/api/reporting.schema";
import {
  globalIndicatorsFormSchema,
  GlobalIndicatorsFormValues,
} from "@/schemas/forms/base/reporting.schema";
import { FetchState } from "@/types/fetch-state.type";
import { sendCockpitRequest } from "@/utils/cockpit-admin.util";

export const GlobalIndicatorsForm = ({
  globalIndicators,
}: Props): ReactElement => {
  const { getFetchState } = useFetchState();
  const [isSaved, setIsSaved] = useState(false);
  const { mutate: saveGlobalIndicators } = useSaveMutation(
    GLOBAL_INDICATORS_SAVE_KEY,
    (values: GlobalIndicatorsFormValues) =>
      sendCockpitRequest("/api/reporting/global-indicators", "PUT", values)
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(globalIndicatorsFormSchema),
    defaultValues: globalIndicators,
  });

  const submit = handleSubmit(async (values) => {
    if ((await saveGlobalIndicators(values)) !== null) {
      reset(values);
      setIsSaved(true);
    }
  });

  return (
    <section>
      <h3 className="fr-h6 text-title-blue-france">Indicateurs globaux</h3>
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-x-6">
          {FIELDS.map(({ name, label, hintText }) => (
            <Input
              key={name}
              label={label}
              hintText={hintText}
              nativeInputProps={{
                ...register(name),
                type: "number",
                min: 0,
                step: name === "budgetAnnuel" ? "any" : 0.1,
              }}
              state={errors[name] ? "error" : "default"}
              stateRelatedMessage={errors[name]?.message}
            />
          ))}
        </div>
        <Button
          type="submit"
          disabled={
            !isDirty ||
            getFetchState(GLOBAL_INDICATORS_SAVE_KEY) === FetchState.LOADING
          }
        >
          Enregistrer
        </Button>
        {isSaved && !isDirty && (
          <p role="status" className="fr-message fr-message--valid mt-2">
            Indicateurs enregistrés
          </p>
        )}
      </form>
    </section>
  );
};

const GLOBAL_INDICATORS_SAVE_KEY = "global-indicators-save";

const NOTE_HINT = `Note sur ${NOTE_MAX}`;

const FIELDS: {
  name: keyof GlobalIndicatorsFormValues;
  label: string;
  hintText: string;
}[] = [
  { name: "budgetAnnuel", label: "Budget annuel", hintText: "En euros" },
  { name: "notePriseEnMain", label: "Prise en main", hintText: NOTE_HINT },
  {
    name: "noteClarteInfos",
    label: "Clarté des informations",
    hintText: NOTE_HINT,
  },
  {
    name: "noteFaciliteUtilisation",
    label: "Facilité d’utilisation",
    hintText: NOTE_HINT,
  },
  {
    name: "noteRobustesseTech",
    label: "Robustesse technique",
    hintText: NOTE_HINT,
  },
  {
    name: "noteRemplacementExcel",
    label: "Remplacement des fichiers Excel",
    hintText: NOTE_HINT,
  },
  { name: "noteGainTemps", label: "Gain de temps", hintText: NOTE_HINT },
  {
    name: "noteAmeliorationPilotage",
    label: "Amélioration du pilotage",
    hintText: NOTE_HINT,
  },
];

type Props = {
  globalIndicators: GlobalIndicatorsApiRead;
};
