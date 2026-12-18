import { useAbility } from "@casl/react";
import { ReactNode } from "react";

import { FormStepTab } from "@/app/components/forms/stepper/FormStepTab";
import {
  ACTUALISATION_STEPS,
  getActualisationFormStepStatus,
} from "@/app/utils/actualisation-form.util";
import { useStructureContext } from "@/contexts/StructureContext";
import { type AppAbility } from "@/lib/casl/rules";
import {
  canAbilityDoOnStructure,
  getStructurePageAction,
  toStructureScope,
} from "@/lib/casl/structure.ability";

const titles: Record<string, ReactNode> = {
  "01-places": <>Places</>,
  "02-documents-financiers": (
    <>
      Documents
      <br />
      financiers
    </>
  ),
  "03-analyse-financiere": (
    <>
      Analyse
      <br />
      financière
    </>
  ),
  "04-actes-administratifs": (
    <>
      Actes
      <br />
      administratifs
    </>
  ),
};

export const ActualisationTabs = ({ currentStep, year }: Props) => {
  const { structure } = useStructureContext();
  const ability = useAbility<AppAbility>();
  const structureScope = toStructureScope(structure);

  const canOpenStep = (route: string): boolean =>
    canAbilityDoOnStructure(
      ability,
      getStructurePageAction("actualisation", route),
      structureScope
    );

  return (
    <div className="grid grid-cols-4 gap-1 -mb-px">
      {ACTUALISATION_STEPS.map((step) => (
        <FormStepTab
          key={step.route}
          title={titles[step.route]}
          href={`/structures/${structure.id}/actualisation/${year}/${step.route}`}
          current={step.route === currentStep}
          status={getActualisationFormStepStatus(step.route, structure, year)}
          validatedLabel="COMPLÉTÉ"
          disabled={!canOpenStep(step.route)}
        />
      ))}
    </div>
  );
};

type Props = {
  currentStep: string;
  year: number;
};
