"use client";

import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { ReactElement, useRef, useState } from "react";
import {
  Control,
  FieldPathByValue,
  FieldValues,
  useController,
} from "react-hook-form";

import { cn } from "@/app/utils/classname.util";

export const CategoryField = <T extends FieldValues>({
  control,
  name,
  legend,
  hintText,
  newOptionLabel,
  emptyOptionLabel,
  categories,
}: Props<T>): ReactElement => {
  const { field, fieldState } = useController({ control, name });
  const value = field.value as string | null;
  const [isNewSelected, setIsNewSelected] = useState(false);
  const [draft, setDraft] = useState("");
  const newCategoryInputRef = useRef<HTMLInputElement>(null);

  const isUnlisted = !!value && !categories.includes(value);
  const isNewCategory = isNewSelected || isUnlisted;
  const newCategory = isUnlisted ? value : draft;

  const selectValue = (nextValue: string | null): void => {
    setIsNewSelected(false);
    field.onChange(nextValue);
  };

  const selectNewCategory = (): void => {
    setIsNewSelected(true);
    field.onChange(newCategory);
  };

  const editNewCategory = (nextValue: string): void => {
    setDraft(nextValue);
    setIsNewSelected(true);
    field.onChange(nextValue);
  };

  const emptyOptions = emptyOptionLabel
    ? [
        {
          label: emptyOptionLabel,
          nativeInputProps: {
            value: "",
            checked: !isNewCategory && value === null,
            onChange: () => selectValue(null),
          },
        },
      ]
    : [];

  return (
    <RadioButtons
      legend={legend}
      hintText={hintText}
      name={name}
      orientation="horizontal"
      options={[
        ...emptyOptions,
        ...categories.map((category) => ({
          label: category,
          nativeInputProps: {
            value: category,
            checked: !isNewCategory && value === category,
            onChange: () => selectValue(category),
          },
        })),
        {
          label: (
            <span className="inline-block w-56 -my-1">
              <input
                ref={newCategoryInputRef}
                className={cn(
                  "fr-input py-1",
                  !isNewCategory && "text-disabled-grey"
                )}
                aria-label={newOptionLabel}
                placeholder={newOptionLabel}
                value={newCategory}
                onFocus={selectNewCategory}
                onChange={(event) => editNewCategory(event.target.value)}
              />
            </span>
          ),
          nativeInputProps: {
            value: "",
            "aria-label": newOptionLabel,
            checked: isNewCategory,
            onChange: () => {
              selectNewCategory();
              newCategoryInputRef.current?.focus();
            },
          },
        },
      ]}
      state={fieldState.error ? "error" : "default"}
      stateRelatedMessage={fieldState.error?.message}
    />
  );
};

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPathByValue<T, string | null>;
  legend: string;
  hintText?: string;
  newOptionLabel: string;
  emptyOptionLabel?: string;
  categories: string[];
};
