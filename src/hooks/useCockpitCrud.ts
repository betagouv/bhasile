"use client";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { ApiError, extractApiError } from "@/app/utils/api-error.util";
import { useFetchState } from "@/contexts/FetchStateContext";
import { FetchState } from "@/types/fetch-state.type";

import { useModalTarget } from "./useModalTarget";

export const sendCockpitRequest = async (
  url: string,
  method: "POST" | "PUT" | "DELETE",
  data?: object
): Promise<void> => {
  const response = await fetch(url, {
    method,
    body: data && JSON.stringify(data),
  });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
};

export const useCockpitCrud = <
  Item extends { id: number },
  Values extends object,
>(
  url: string,
  modals: { item: CockpitModal; delete: CockpitModal }
) => {
  const { getFetchState } = useFetchState();
  const { mutate } = useSaveMutation(url, (action: () => Promise<void>) =>
    action()
  );
  const itemModal = useModalTarget<Item>(modals.item);
  const deleteModal = useModalTarget<Item>(modals.delete);

  const save = async (
    action: () => Promise<void>,
    modal?: CockpitModal
  ): Promise<boolean> => {
    const isSaved = (await mutate(action)) !== null;
    if (isSaved) {
      modal?.close();
    }
    return isSaved;
  };

  const submitItem = (values: Values): Promise<boolean> =>
    save(
      () =>
        itemModal.target
          ? sendCockpitRequest(`${url}/${itemModal.target.id}`, "PUT", values)
          : sendCockpitRequest(url, "POST", values),
      modals.item
    );

  const confirmDelete = (): Promise<boolean> =>
    save(
      () => sendCockpitRequest(`${url}/${deleteModal.target!.id}`, "DELETE"),
      modals.delete
    );

  return {
    itemModal,
    deleteModal,
    submitItem,
    confirmDelete,
    save,
    isSaving: getFetchState(url) === FetchState.LOADING,
  };
};

type CockpitModal = { open: () => void; close: () => void };
