"use client";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { FetchState } from "@/types/fetch-state.type";

export const useCockpitSave = (saveKey: string) => {
  const { getFetchState } = useFetchState();
  const { mutate } = useSaveMutation(saveKey, (action: () => Promise<void>) =>
    action()
  );

  const save = async (
    action: () => Promise<void>,
    modal?: { close: () => void }
  ): Promise<boolean> => {
    const isSaved = (await mutate(action)) !== null;
    if (isSaved) {
      modal?.close();
    }
    return isSaved;
  };

  return { save, isSaving: getFetchState(saveKey) === FetchState.LOADING };
};
