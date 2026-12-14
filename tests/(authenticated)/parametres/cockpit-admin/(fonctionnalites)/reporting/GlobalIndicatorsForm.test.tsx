import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createGlobalIndicatorsValues } from "tests/test-utils/factories/reporting.factory";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GlobalIndicatorsForm } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/reporting/_components/GlobalIndicatorsForm";
import { FetchStateProvider } from "@/contexts/FetchStateContext";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
  usePathname: () => "/parametres/cockpit-admin/reporting",
}));

const renderForm = () =>
  render(
    <FetchStateProvider>
      <GlobalIndicatorsForm globalIndicators={createGlobalIndicatorsValues()} />
    </FetchStateProvider>
  );

describe("GlobalIndicatorsForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, null));
  });

  it("pré-remplit les valeurs actuelles et n'active l'enregistrement qu'après une modification", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.getByLabelText(/Prise en main/)).toHaveValue(7.5);
    const saveButton = screen.getByRole("button", { name: "Enregistrer" });
    expect(saveButton).toBeDisabled();

    await user.type(screen.getByLabelText(/Amélioration du pilotage/), "6");

    expect(saveButton).toBeEnabled();
  });

  it("enregistre les indicateurs en nombres, champ vidé compris, et le confirme jusqu'à la modification suivante", async () => {
    const user = userEvent.setup();
    renderForm();

    const note = screen.getByLabelText(/Gain de temps/);
    await user.clear(note);
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    await expectJsonRequest(
      "/api/reporting/global-indicators",
      "PUT",
      createGlobalIndicatorsValues({ noteGainTemps: null })
    );
    expect(mockRefresh).toHaveBeenCalled();
    expect(
      await screen.findByText("Indicateurs enregistrés")
    ).toBeInTheDocument();

    await user.type(note, "8");

    expect(
      screen.queryByText("Indicateurs enregistrés")
    ).not.toBeInTheDocument();
  });

  it("affiche l'erreur de validation sans enregistrer", async () => {
    const user = userEvent.setup();
    renderForm();

    const note = screen.getByLabelText(/Gain de temps/);
    await user.clear(note);
    await user.type(note, "11");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(
      await screen.findByText("La note doit être comprise entre 0 et 10")
    ).toBeVisible();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
