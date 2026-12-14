import Tag from "@codegouvfr/react-dsfr/Tag";
import Link from "next/link";
import { ReactNode } from "react";

import { cn } from "@/app/utils/classname.util";
import { isStepNotStarted, StepStatus } from "@/types/form.type";

export const FormStepTab = ({
  title,
  href,
  current,
  status,
  validatedLabel,
  pendingLabel = "À COMPLÉTER",
  disabled = false,
}: Props) => {
  const content = (
    <>
      <span
        className={cn(
          "flex justify-between mb-2",
          disabled ? "text-disabled-grey" : "text-title-blue-france"
        )}
      >
        <strong>{title}</strong>
        {!disabled && <span className="fr-icon-arrow-right-line"></span>}
      </span>
      <StepStatusTag
        status={status}
        validatedLabel={validatedLabel}
        pendingLabel={pendingLabel}
      />
    </>
  );

  if (disabled) {
    return (
      <div
        aria-disabled="true"
        className={cn(
          TAB_CLASSNAME,
          "bg-disabled-grey cursor-not-allowed opacity-60"
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        TAB_CLASSNAME,
        current
          ? "bg-white border-b-0"
          : "bg-alt-blue-france hover:bg-alt-blue-france-hover"
      )}
    >
      {content}
    </Link>
  );
};

type Props = {
  title: ReactNode;
  href: string;
  current: boolean;
  status: StepStatus;
  validatedLabel: string;
  pendingLabel?: string;
  disabled?: boolean;
};

const TAB_CLASSNAME =
  "h-full flex flex-col justify-between py-3 pr-3 pl-5 border-default-grey border rounded-t-sm";

const StepStatusTag = ({
  status,
  validatedLabel,
  pendingLabel,
}: StepStatusTagProps) => (
  <>
    {status === StepStatus.VALIDE && (
      <Tag
        className="bg-(--success-950-100)! text-(---success-425-625)! font-bold"
        iconId="fr-icon-check-line"
        small
      >
        {validatedLabel}
      </Tag>
    )}
    {status === StepStatus.A_VERIFIER && (
      <Tag
        className="bg-(--color-background-contrast-yellow-tournesol)! text-(--color-text-action-high-yellow-tournesol)! font-bold"
        iconId="fr-icon-eye-line"
        small
      >
        À VÉRIFIER
      </Tag>
    )}
    {isStepNotStarted(status) && (
      <Tag
        className="bg-(--color-background-contrast-warning)!  text-(--color-text-default-warning)! font-bold"
        iconId="fr-icon-eye-line"
        small
      >
        {pendingLabel}
      </Tag>
    )}
  </>
);

type StepStatusTagProps = {
  status: StepStatus;
  validatedLabel: string;
  pendingLabel: string;
};
