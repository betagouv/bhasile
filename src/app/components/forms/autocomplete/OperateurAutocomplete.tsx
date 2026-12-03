"use client";

import { ReactElement, Ref } from "react";

import { useOperateurSuggestion } from "@/app/hooks/useOperateurSuggestion";

import { AutocompleteField } from "./AutocompleteField";

export const OperateurAutocomplete = ({
  operateurName,
  setOperateurName,
  setOperateurId,
  externalInvalid,
  externalError,
  inputRef,
  onBlurExtra,
  disabled,
  id = LABELS.id,
  label = LABELS.label,
}: Props): ReactElement => {
  const { searchOperateurs } = useOperateurSuggestion();

  return (
    <AutocompleteField
      {...LABELS}
      id={id}
      label={label}
      name="operateur.name"
      value={operateurName ?? ""}
      inputRef={inputRef}
      onBlurExtra={onBlurExtra}
      onValueChange={(next) => setOperateurName(next || undefined)}
      onSelect={(suggestion) => {
        setOperateurName(suggestion.label);
        const id = Number(suggestion.id);
        if (!Number.isNaN(id)) {
          setOperateurId?.(id);
        }
      }}
      onClear={() => setOperateurId?.(undefined)}
      fetchSuggestions={searchOperateurs}
      externalInvalid={externalInvalid}
      externalError={externalError}
      disabled={disabled}
    />
  );
};

type Props = {
  operateurName: string | undefined;
  setOperateurName: (name: string | undefined) => void;
  setOperateurId?: (id: number | undefined) => void;
  externalInvalid?: boolean;
  externalError?: string;
  inputRef?: Ref<HTMLInputElement>;
  onBlurExtra?: () => void;
  id?: string;
  label?: string;
  disabled?: boolean;
};

const LABELS = {
  id: "operateur",
  label: "Opérateur",
  notSelectedError:
    "Veuillez sélectionner un opérateur dans la liste déroulante",
  emptyMessage: "Continuez à saisir le nom de l'opérateur",
};
