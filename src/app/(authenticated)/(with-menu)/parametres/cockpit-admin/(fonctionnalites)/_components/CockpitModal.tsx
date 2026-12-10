"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ComponentProps, ReactElement, ReactNode } from "react";

export const CockpitModal = ({
  modal,
  title,
  size,
  confirmLabel,
  isSaving,
  onConfirm,
  children,
}: Props): ReactElement => (
  <modal.Component
    title={title}
    size={size}
    buttons={[
      { doClosesModal: true, children: "Annuler", type: "button" },
      {
        doClosesModal: false,
        children: confirmLabel,
        type: "button",
        disabled: isSaving,
        onClick: onConfirm,
      },
    ]}
  >
    {children}
  </modal.Component>
);

export type CockpitModalInstance = ReturnType<typeof createModal>;

type Props = {
  modal: CockpitModalInstance;
  title: string;
  size?: ComponentProps<CockpitModalInstance["Component"]>["size"];
  confirmLabel: string;
  isSaving: boolean;
  onConfirm: () => void;
  children: ReactNode;
};
