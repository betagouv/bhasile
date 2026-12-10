import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createGlobalIndicatorsValues,
  createSupportContactApiRead,
} from "tests/test-utils/factories/reporting.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GlobalIndicatorsForm } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/reporting/_components/GlobalIndicatorsForm";
import { SupportContactsTable } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/reporting/_components/SupportContactsTable";
import { FetchStateProvider } from "@/contexts/FetchStateContext";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
  usePathname: () => "/parametres/cockpit-admin/reporting",
}));

const expectPut = (url: string, body: object) =>
  waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(url, {
      method: "PUT",
      body: JSON.stringify(body),
    })
  );

describe("GlobalIndicatorsForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
  });

  const renderForm = () =>
    render(
      <FetchStateProvider>
        <GlobalIndicatorsForm
          globalIndicators={createGlobalIndicatorsValues()}
        />
      </FetchStateProvider>
    );

  it("pré-remplit les valeurs actuelles et n'active l'enregistrement qu'après une modification", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.getByLabelText(/Prise en main/)).toHaveValue(7.5);
    const saveButton = screen.getByRole("button", { name: "Enregistrer" });
    expect(saveButton).toBeDisabled();

    await user.type(screen.getByLabelText(/Amélioration du pilotage/), "6");

    expect(saveButton).toBeEnabled();
  });

  it("enregistre les indicateurs en nombres, champ vidé compris", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.clear(screen.getByLabelText(/Gain de temps/));
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    await expectPut(
      "/api/reporting/global-indicators",
      createGlobalIndicatorsValues({ noteGainTemps: null })
    );
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("n'enregistre pas une note au-dessus de 10", async () => {
    const user = userEvent.setup();
    renderForm();

    const note = screen.getByLabelText(/Gain de temps/);
    await user.clear(note);
    await user.type(note, "11");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(
      await screen.findByText("La note doit être comprise entre 0 et 10")
    ).toBeVisible();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("SupportContactsTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
  });

  it("signale l'absence de mois à compléter", () => {
    render(
      <FetchStateProvider>
        <SupportContactsTable supportContacts={[]} />
      </FetchStateProvider>
    );

    expect(
      screen.getByText("Aucun mois à compléter pour le moment.")
    ).toBeInTheDocument();
  });

  it("complète un mois créé par le cron", async () => {
    const user = userEvent.setup();
    render(
      <FetchStateProvider>
        <SupportContactsTable
          supportContacts={[createSupportContactApiRead({ id: 7 })]}
        />
      </FetchStateProvider>
    );

    await user.click(screen.getByRole("button", { name: "Modifier" }));
    const dialog = screen.getByRole("dialog", {
      name: "Contacts support : novembre 2026",
    });
    await user.type(within(dialog).getByLabelText("Appels"), "3");
    await user.type(within(dialog).getByLabelText("Mails"), "12");
    await user.click(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    );

    await expectPut("/api/reporting/support-contacts/7", {
      phoneCallsCount: 3,
      emailsCount: 12,
      notes: null,
    });
  });
});
