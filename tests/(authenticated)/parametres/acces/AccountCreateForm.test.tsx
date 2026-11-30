import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createPerimeterApiRead } from "tests/test-utils/factories/agent.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountCreateForm } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountCreateForm";
import { FetchStateProvider } from "@/contexts/FetchStateContext";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  usePathname: () => "/parametres/acces/ajout",
}));

const finistere = createPerimeterApiRead();
const bretagne = createPerimeterApiRead({
  id: 5,
  name: "DREETS Bretagne",
  scope: "REGION",
  zoneKey: "REGION:53",
  zoneLabel: "Bretagne",
  zoneName: "Bretagne",
});

const morbihan = createPerimeterApiRead({
  id: 7,
  name: "DDETS Morbihan",
  zoneKey: "DEPARTEMENT:56",
  zoneLabel: "56 – Morbihan",
  zoneName: "Morbihan",
});

const renderForm = (perimeters = [finistere, bretagne]) =>
  render(renderFormElement(perimeters));

const renderFormElement = (perimeters = [finistere, bretagne]) => (
  <FetchStateProvider>
    <AccountCreateForm
      perimeters={perimeters}
      zones={[
        { scope: "DEPARTEMENT", id: "29", name: "Finistère" },
        { scope: "DEPARTEMENT", id: "56", name: "Morbihan" },
      ]}
    />
  </FetchStateProvider>
);

const lastRequestBody = (): unknown =>
  JSON.parse(vi.mocked(global.fetch).mock.lastCall![1]!.body as string);

describe("AccountCreateForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 7 }),
    });
  });

  it("crée un compte rattaché à l'entité choisie puis revient à la liste", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "3");

    expect(
      screen.getByText(/Toutes les structures du département/)
    ).toHaveTextContent("Finistère");
    expect(screen.getByText("Administrer")).toBeInTheDocument();
    expect(screen.getByText("Voir")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/parametres/acces")
    );
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/agents",
      expect.objectContaining({ method: "POST" })
    );
    expect(lastRequestBody()).toEqual({
      email: "jeremie@var.gouv.fr",
      perimeterId: 3,
    });
  });

  it("ne propose que les entités de l'échelle choisie", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(
      screen.getByLabelText("Échelle rattachement"),
      "REGION"
    );
    const entity = screen.getByLabelText("Entité rattachement");

    expect(
      within(entity)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["Choisir une entité", "DREETS Bretagne · Bretagne"]);
  });

  it("refuse la création sans entité choisie", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    expect(
      await screen.findByText("Le périmètre est requis")
    ).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("affiche le message de l'API quand la création du compte échoue", async () => {
    const user = userEvent.setup();
    vi.mocked(global.fetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: () =>
        Promise.resolve({
          error: "Un compte existe déjà pour jeremie@var.gouv.fr",
        }),
    } as Response);
    renderForm();

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "3");
    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByText(/Un compte existe déjà pour jeremie@var.gouv.fr/)
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("crée un périmètre manquant et le choisit comme entité", async () => {
    const user = userEvent.setup();
    const { rerender } = render(renderFormElement());

    await user.click(
      screen.getByRole("button", { name: "Créer un périmètre" })
    );
    const dialog = screen.getByRole("dialog", { name: "Créer un périmètre" });
    await user.selectOptions(
      within(dialog).getByLabelText("Département"),
      "56"
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Créer le périmètre" })
    );

    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/perimeters",
        expect.objectContaining({ method: "POST" })
      )
    );
    expect(lastRequestBody()).toEqual({
      scope: "DEPARTEMENT",
      departementNumero: "56",
      name: "DDETS Morbihan",
    });
    await waitFor(() =>
      expect(screen.getByLabelText("Entité rattachement")).toHaveValue("7")
    );
    expect(
      screen.getByText(/Toutes les structures du département/)
    ).toHaveTextContent("Morbihan");

    rerender(renderFormElement([finistere, bretagne, morbihan]));
    expect(screen.getByLabelText("Entité rattachement")).toHaveValue("7");
  });
});
