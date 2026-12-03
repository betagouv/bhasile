import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createBretagnePerimeterApiRead,
  createMorbihanPerimeterApiRead,
  createPerimeterApiRead,
} from "tests/test-utils/factories/agent.factory";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountCreateForm } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountCreateForm";
import { FetchStateProvider } from "@/contexts/FetchStateContext";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  usePathname: () => "/parametres/acces/ajout",
}));

const finistere = createPerimeterApiRead();
const bretagne = createBretagnePerimeterApiRead();
const morbihan = createMorbihanPerimeterApiRead();

const form = (perimeters = [finistere, bretagne]) => (
  <FetchStateProvider>
    <AccountCreateForm
      perimeters={perimeters}
      zones={[
        { scope: "DEPARTEMENT", id: "29", name: "Finistère" },
        { scope: "DEPARTEMENT", id: "56", name: "Morbihan" },
      ]}
      initialEmail={null}
      backHref="/parametres/acces/en-attente"
    />
  </FetchStateProvider>
);

describe("AccountCreateForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(201, { id: morbihan.id }));
  });

  it("crée un compte rattaché à l'entité choisie puis revient à la liste d'origine", async () => {
    const user = userEvent.setup();
    render(form());

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "3");

    expect(
      screen.getByText(/Toutes les structures du département/)
    ).toHaveTextContent("Finistère");
    expect(screen.getByText("Administrer")).toBeInTheDocument();
    expect(screen.getByText("Voir")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    await expectJsonRequest("/api/agents", "POST", {
      email: "jeremie@var.gouv.fr",
      perimeterId: 3,
    });
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/parametres/acces/en-attente")
    );
  });

  it("crée le compte en validant le champ email avec Entrée", async () => {
    const user = userEvent.setup();
    render(form());

    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "3");
    await user.type(
      screen.getByLabelText("Email"),
      "jeremie@var.gouv.fr{Enter}"
    );

    await expectJsonRequest("/api/agents", "POST", {
      email: "jeremie@var.gouv.fr",
      perimeterId: 3,
    });
  });

  it("rend la modale de périmètre hors du formulaire du compte", async () => {
    const user = userEvent.setup();
    render(form());

    await user.click(
      screen.getByRole("button", { name: "Créer un périmètre" })
    );

    expect(
      screen.getByRole("dialog", { name: "Créer un périmètre" }).closest("form")
    ).toBeNull();
  });

  it("ne propose que les entités de l'échelle choisie", async () => {
    const user = userEvent.setup();
    render(form());

    await user.selectOptions(
      screen.getByLabelText("Échelle rattachement"),
      "REGION"
    );

    expect(
      within(screen.getByLabelText("Entité rattachement"))
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["Choisir une entité", "DREETS Bretagne · Bretagne"]);
  });

  it("refuse la création sans entité choisie", async () => {
    const user = userEvent.setup();
    render(form());

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    expect(
      await screen.findByText("Le périmètre est requis")
    ).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("affiche le message de l'API quand la création du compte échoue", async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValue(
      toJsonResponse(409, {
        error: "Un compte existe déjà pour jeremie@var.gouv.fr",
      })
    );
    render(form());

    await user.type(screen.getByLabelText("Email"), "jeremie@var.gouv.fr");
    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "3");
    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getByText(/Un compte existe déjà pour jeremie@var.gouv.fr/)
    ).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("crée un périmètre manquant et le choisit comme entité, avant comme après le rafraîchissement", async () => {
    const user = userEvent.setup();
    const { rerender } = render(form());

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

    await expectJsonRequest("/api/perimeters", "POST", {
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

    rerender(form([finistere, bretagne, morbihan]));
    expect(screen.getByLabelText("Entité rattachement")).toHaveValue("7");
  });
});
