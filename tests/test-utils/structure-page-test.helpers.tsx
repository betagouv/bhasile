import { AbilityProvider } from "@casl/react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactElement } from "react";
import { vi } from "vitest";

import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { StructureProvider } from "@/contexts/StructureContext";
import { defineAbilityFor } from "@/lib/casl/rules";
import { StructureApiRead } from "@/schemas/api/structure.schema";
import { StepStatus } from "@/types/form.type";
import { SessionUser } from "@/types/global";

import { createNationalAgent } from "./factories/session-user.factory";

export type FinalisationStepValidationPayload = {
  id: number;
  forms: Array<{
    formSteps: Array<{
      stepDefinition: { label: string };
      status: StepStatus;
    }>;
  }>;
};

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {};
}

export const renderWithStructurePageProviders = (
  structure: StructureApiRead,
  page: ReactElement,
  user: SessionUser = createNationalAgent()
) =>
  render(
    <AbilityProvider value={defineAbilityFor(user)}>
      <FetchStateProvider>
        <StructureProvider entity={structure}>{page}</StructureProvider>
      </FetchStateProvider>
    </AbilityProvider>
  );

const isPutStructuresCall = (call: unknown[]) =>
  typeof call[0] === "string" &&
  /^\/api\/structures\/\d+$/.test(call[0]) &&
  (call[1] as RequestInit | undefined)?.method === "PUT";

export const findPutStructuresCall = (mockedFetch: {
  mock: { calls: unknown[][] };
}) => mockedFetch.mock.calls.reverse().find(isPutStructuresCall);

export const getPutStructuresPayload = <T,>(mockedFetch: {
  mock: { calls: unknown[][] };
}) => {
  const putCall = findPutStructuresCall(mockedFetch);
  if (!putCall) {
    throw new Error("Expected one PUT call to /api/structures/:id");
  }

  return JSON.parse((putCall[1] as RequestInit).body as string) as T;
};

export const getLatestPutStructuresPayloadMatching = <T,>(
  mockedFetch: { mock: { calls: unknown[][] } },
  predicate: (payload: T) => boolean
) => {
  const putCalls = mockedFetch.mock.calls.reverse().filter(isPutStructuresCall);

  for (const call of putCalls) {
    const payload = JSON.parse((call[1] as RequestInit).body as string) as T;
    if (predicate(payload)) {
      return payload;
    }
  }

  throw new Error("Expected one matching PUT call to /api/structures/:id");
};

export const clickButtonByName = async (name: string) => {
  await waitFor(() => {
    screen.getByRole("button", { name });
  });
  await userEvent.click(screen.getByRole("button", { name }));
};

export const flushAutoSaveDebounce = async (delayMs = 500) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(delayMs);
    await vi.runOnlyPendingTimersAsync();
    await Promise.resolve();
  });
};

export const expectFinalisationStepValidation = (
  payload: FinalisationStepValidationPayload,
  expected: {
    structureId: number;
    stepLabel: string;
    nextRoute?: string;
    mockRouterPush: (...args: unknown[]) => unknown;
  }
) => {
  expect(payload.id).toBe(expected.structureId);
  expect(payload.forms[0].formSteps).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        stepDefinition: expect.objectContaining({ label: expected.stepLabel }),
        status: StepStatus.VALIDE,
      }),
    ])
  );

  if (expected.nextRoute) {
    expect(expected.mockRouterPush).toHaveBeenCalledWith(expected.nextRoute);
  }
};
