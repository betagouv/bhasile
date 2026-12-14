"use client";

import { ReactElement } from "react";

import { CockpitModal, CockpitModalInstance } from "./CockpitModal";

export const DeleteModal = ({
  modal,
  title,
  message,
  itemLabel,
  isSaving,
  onConfirm,
}: Props): ReactElement => (
  <CockpitModal
    modal={modal}
    title={title}
    confirmLabel="Supprimer"
    isSaving={isSaving}
    onConfirm={onConfirm}
  >
    <p className="mb-2">{message}</p>
    {itemLabel && <p className="font-bold mb-0">{itemLabel}</p>}
  </CockpitModal>
);

type Props = {
  modal: CockpitModalInstance;
  title: string;
  message: string;
  itemLabel: string | null;
  isSaving: boolean;
  onConfirm: () => void;
};
