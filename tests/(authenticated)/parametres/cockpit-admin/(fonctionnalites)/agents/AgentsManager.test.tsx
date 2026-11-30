import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import { ReactElement } from "react";
import {
  createAgentApiRead,
  createPerimeterApiRead,
} from "tests/test-utils/factories/agent.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AgentsManager } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/agents/_components/AgentsManager";
import { perimeterCreateModal } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/agents/_components/PerimeterCreateModal";
import { FetchStateProvider } from "@/contexts/FetchStateContext";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/parametres/cockpit-admin/agents",
}));

const finistere = createPerimeterApiRead();
const pending = createAgentApiRead();
const active = createAgentApiRead({
  id: 13,
  email: "actif@morbihan.gouv.fr",
  name: "Paul Actif",
  status: "ACTIVATED",
  perimeter: { id: 3, name: "DDETS Finistère" },
});

const morbihan = createPerimeterApiRead({
  id: 7,
  name: "DDETS Morbihan",
  zoneKey: "DEPARTEMENT:56",
  zoneLabel: "56 – Morbihan",
});

const renderManager = (perimeters = [finistere]) => (
  <FetchStateProvider>
    <AgentsManager
      agents={[pending, active]}
      perimeters={perimeters}
      zones={[
        { scope: "DEPARTEMENT", id: "29", name: "Finistère" },
        { scope: "DEPARTEMENT", id: "56", name: "Morbihan" },
      ]}
    />
  </FetchStateProvider>
);

const expectRequest = async (
  url: string,
  method: string,
  body: unknown
): Promise<void> => {
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ method })
    )
  );
  expect(
    JSON.parse(vi.mocked(global.fetch).mock.lastCall![1]!.body as string)
  ).toEqual(body);
};

const createMorbihanFrom = async (
  user: UserEvent,
  dialog: HTMLElement,
  rerender: (ui: ReactElement) => void
): Promise<void> => {
  await user.click(
    within(dialog).getByRole("button", { name: "Créer un périmètre" })
  );
  const perimeterDialog = screen.getByRole("dialog", {
    name: "Créer un périmètre",
  });
  await user.selectOptions(
    within(perimeterDialog).getByLabelText("Département"),
    "56"
  );
  await user.click(
    within(perimeterDialog).getByRole("button", { name: "Créer le périmètre" })
  );
  rerender(renderManager([finistere, morbihan]));
};

const getOptionLabels = (select: HTMLElement): (string | null)[] =>
  within(select)
    .getAllByRole("option")
    .map((option) => option.textContent);

describe("AgentsManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ id: morbihan.id }),
    });
  });

  it("affiche les comptes en attente par défaut et filtre par la recherche", async () => {
    const user = userEvent.setup();
    render(renderManager());

    expect(screen.getByText(pending.email)).toBeInTheDocument();
    expect(screen.queryByText(active.email)).not.toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Rechercher par email ou nom"),
      "paul"
    );
    expect(screen.getByLabelText("En attente (0)")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Actif (1)"));

    expect(screen.getByText(active.email)).toBeInTheDocument();
  });

  it("valide un agent en attente dans le périmètre choisi", async () => {
    const user = userEvent.setup();
    render(renderManager());

    await user.click(screen.getByRole("button", { name: "Valider" }));
    const dialog = screen.getByRole("dialog", { name: "Valider l’agent" });
    expect(
      within(dialog).getByRole("button", { name: "Valider" })
    ).toBeDisabled();
    await user.selectOptions(within(dialog).getByLabelText("Périmètre"), "3");
    await user.click(within(dialog).getByRole("button", { name: "Valider" }));

    await expectRequest("/api/agents/12", "PUT", {
      status: "ACTIVATED",
      perimeterId: 3,
    });
  });

  it("désactive un agent actif après confirmation", async () => {
    const user = userEvent.setup();
    render(renderManager());

    await user.click(screen.getByLabelText("Actif (1)"));
    await user.click(screen.getByRole("button", { name: "Désactiver" }));
    const dialog = screen.getByRole("dialog", { name: "Désactiver l’agent" });
    await user.click(
      within(dialog).getByRole("button", { name: "Désactiver" })
    );

    await expectRequest("/api/agents/13", "PUT", { status: "DEACTIVATED" });
  });

  it("signale les périmètres existants sur la zone et pré-remplit le nom", async () => {
    const user = userEvent.setup();
    render(renderManager());

    await user.click(
      screen.getByRole("button", { name: "Créer un périmètre" })
    );
    const dialog = screen.getByRole("dialog", { name: "Créer un périmètre" });
    await user.selectOptions(
      within(dialog).getByLabelText("Département"),
      "29"
    );

    expect(
      within(dialog).getByText(
        /1 périmètre existe déjà sur cette zone : DDETS Finistère/
      )
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Nom du périmètre/)).toHaveValue(
      "DDETS Finistère"
    );

    await user.type(
      within(dialog).getByLabelText(/Nom du périmètre/),
      " – SIAO"
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Créer le périmètre" })
    );

    await expectRequest("/api/perimeters", "POST", {
      scope: "DEPARTEMENT",
      departementNumero: "29",
      name: "DDETS Finistère – SIAO",
    });
  });

  it("filtre les périmètres par nom sans tenir compte des accents, sans en choisir un", async () => {
    const user = userEvent.setup();
    render(renderManager([finistere, morbihan]));

    await user.click(screen.getByRole("button", { name: "Valider" }));
    const dialog = screen.getByRole("dialog", { name: "Valider l’agent" });
    await user.type(
      within(dialog).getByLabelText(/Rechercher un périmètre/),
      "finistere"
    );

    const select = within(dialog).getByLabelText("Périmètre");
    expect(getOptionLabels(select)).toEqual([
      "Choisir un périmètre",
      "DDETS Finistère",
    ]);
    expect(select).toHaveValue("");
  });

  it("garde le périmètre de l'agent quand la recherche ne le trouve pas", async () => {
    const user = userEvent.setup();
    render(renderManager([finistere, morbihan]));

    await user.click(screen.getByLabelText("Actif (1)"));
    await user.click(
      screen.getByRole("button", { name: "Changer de périmètre" })
    );
    const dialog = screen.getByRole("dialog", { name: "Changer de périmètre" });
    await user.type(
      within(dialog).getByLabelText(/Rechercher un périmètre/),
      "morbihan"
    );

    const select = within(dialog).getByLabelText("Périmètre");
    expect(getOptionLabels(select)).toEqual([
      "Choisir un périmètre",
      "DDETS Finistère",
      "DDETS Morbihan",
    ]);
    expect(select).toHaveValue("3");
  });

  it("crée un périmètre depuis la validation puis y revient avec ce périmètre choisi", async () => {
    const user = userEvent.setup();
    const { rerender } = render(renderManager());

    await user.click(screen.getByRole("button", { name: "Valider" }));
    await createMorbihanFrom(
      user,
      screen.getByRole("dialog", { name: "Valider l’agent" }),
      rerender
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Valider l’agent",
    });
    expect(within(dialog).getByLabelText("Périmètre")).toHaveValue("7");
  });

  it("crée un périmètre depuis l'ajout d'un agent puis y revient sans perdre l'email saisi", async () => {
    const user = userEvent.setup();
    const { rerender } = render(renderManager());

    await user.click(screen.getByRole("button", { name: "Ajouter un agent" }));
    const addDialog = screen.getByRole("dialog", { name: "Ajouter un agent" });
    await user.type(
      within(addDialog).getByLabelText("Adresse mail"),
      "nouvel@morbihan.gouv.fr"
    );
    await createMorbihanFrom(user, addDialog, rerender);

    const dialog = await screen.findByRole("dialog", {
      name: "Ajouter un agent",
    });
    expect(within(dialog).getByLabelText("Adresse mail")).toHaveValue(
      "nouvel@morbihan.gouv.fr"
    );
    expect(within(dialog).getByLabelText("Périmètre")).toHaveValue("7");
  });

  it("revient à l'ajout d'un agent sans perdre la saisie quand la création de périmètre est annulée", async () => {
    const user = userEvent.setup();
    render(renderManager());

    await user.click(screen.getByRole("button", { name: "Ajouter un agent" }));
    const addDialog = screen.getByRole("dialog", { name: "Ajouter un agent" });
    await user.type(
      within(addDialog).getByLabelText("Adresse mail"),
      "nouvel@finistere.gouv.fr"
    );
    await user.selectOptions(
      within(addDialog).getByLabelText("Périmètre"),
      "3"
    );
    await user.click(
      within(addDialog).getByRole("button", { name: "Créer un périmètre" })
    );
    expect(
      screen.queryByRole("dialog", { name: "Ajouter un agent" })
    ).not.toBeInTheDocument();

    act(() => perimeterCreateModal.close());

    const dialog = await screen.findByRole("dialog", {
      name: "Ajouter un agent",
    });
    expect(within(dialog).getByLabelText("Adresse mail")).toHaveValue(
      "nouvel@finistere.gouv.fr"
    );
    expect(within(dialog).getByLabelText("Périmètre")).toHaveValue("3");
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
