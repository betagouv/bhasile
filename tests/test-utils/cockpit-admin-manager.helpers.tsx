import { render, screen, waitFor, within } from "@testing-library/react";
import { UserEvent } from "@testing-library/user-event";
import { ReactElement } from "react";
import { expect } from "vitest";

import { FetchStateProvider } from "@/contexts/FetchStateContext";

export const renderWithFetchState = (manager: ReactElement) =>
  render(<FetchStateProvider>{manager}</FetchStateProvider>);

export const openDialog = async (
  user: UserEvent,
  buttonName: string,
  dialogName: string,
  container: HTMLElement = document.body
): Promise<HTMLElement> => {
  await user.click(within(container).getByRole("button", { name: buttonName }));
  return screen.getByRole("dialog", { name: dialogName });
};

export const getHeadingSection = (name: string): HTMLElement =>
  screen.getByRole("heading", { name }).closest("section") as HTMLElement;

export const clickIn = (user: UserEvent, dialog: HTMLElement, name: string) =>
  user.click(within(dialog).getByRole("button", { name }));

export const expectRequest = (url: string, method: string, body?: object) =>
  waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(url, {
      method,
      body: body && JSON.stringify(body),
    })
  );
