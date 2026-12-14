"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { ReactElement } from "react";
import {
  Control,
  FieldPathByValue,
  FieldValues,
  useController,
} from "react-hook-form";

import { Markdown } from "@/components/Markdown";

export const MarkdownField = <T extends FieldValues>({
  control,
  name,
  label,
  rows,
}: Props<T>): ReactElement => {
  const { field, fieldState } = useController({ control, name });
  const value = field.value as string;

  return (
    <>
      <Input
        label={label}
        hintText="Mise en forme Markdown : **gras**, listes avec -, liens [texte](https://…)"
        textArea
        nativeTextAreaProps={{ ...field, rows }}
        state={fieldState.error ? "error" : "default"}
        stateRelatedMessage={fieldState.error?.message}
      />
      {value?.trim() && (
        <div className="border border-default-grey rounded p-4">
          <p className="text-sm text-mention-grey mb-2">Aperçu</p>
          <Markdown content={value} />
        </div>
      )}
    </>
  );
};

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPathByValue<T, string>;
  label: string;
  rows: number;
};
