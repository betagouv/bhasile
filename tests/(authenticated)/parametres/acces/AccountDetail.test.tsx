import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createAgentApiRead,
  createPerimeterApiRead,
} from "tests/test-utils/factories/agent.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDetail } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountDetail";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { AgentApiRead } from "@/types/agent.type";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/parametres/acces/12",
}));

const finistere = createPerimeterApiRead();
const morbihan = createPerimeterApiRead({
  id: 7,
  name: "DDETS Morbihan",
  zoneKey: "DEPARTEMENT:56",
  zoneLabel: "56 – Morbihan",
  zoneName: "Morbihan",
});

const renderDetail = (agent: AgentApiRead) =>
  render(
    <FetchStateProvider>
      <AccountDetail
        agent={agent}
        perimeters={[finistere, morbihan]}
        zones={[]}
      />
    </FetchStateProvider>
  );

const expectAccessRequest = async (body: unknown): Promise<void> => {
  await waitFor(() =>
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/agents/12",
      expect.objectContaining({ method: "PUT" })
    )
  );
  expect(
    JSON.parse(vi.mocked(global.fetch).mock.lastCall![1]!.body as string)
  ).toEqual(body);
};

describe("AccountDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
  });

  it("valide un compte en attente une fois son entité choisie", async () => {
    const user = userEvent.setup();
    renderDetail(createAgentApiRead());

    const validate = screen.getByRole("button", { name: "Valider le compte" });
    expect(validate).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Désactiver le compte de Bhasile" })
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "7");
    await user.click(validate);

    await expectAccessRequest({ status: "ACTIVATED", perimeterId: 7 });
  });

  it("n'affiche l'enregistrement d'un compte actif qu'après un changement d'entité", async () => {
    const user = userEvent.setup();
    renderDetail(
      createAgentApiRead({ status: "ACTIVATED", perimeter: finistere })
    );

    expect(screen.getByLabelText("Entité rattachement")).toHaveValue("3");
    expect(
      screen.queryByRole("button", { name: "Enregistrer" })
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Entité rattachement"), "7");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));

    await expectAccessRequest({ status: "ACTIVATED", perimeterId: 7 });
  });

  it("désactive un compte actif après confirmation", async () => {
    const user = userEvent.setup();
    renderDetail(
      createAgentApiRead({ status: "ACTIVATED", perimeter: finistere })
    );

    await user.click(
      screen.getByRole("button", { name: "Désactiver le compte de Bhasile" })
    );
    const dialog = screen.getByRole("dialog", { name: "Désactiver l’agent" });
    await user.click(
      within(dialog).getByRole("button", { name: "Désactiver" })
    );

    await expectAccessRequest({ status: "DEACTIVATED" });
  });

  it("réactive un compte désactivé dans son entité conservée", async () => {
    const user = userEvent.setup();
    renderDetail(
      createAgentApiRead({ status: "DEACTIVATED", perimeter: finistere })
    );

    await user.click(
      screen.getByRole("button", { name: "Réactiver le compte" })
    );

    await expectAccessRequest({ status: "ACTIVATED", perimeterId: 3 });
  });

  it("affiche l'email verrouillé et la dernière connexion", () => {
    renderDetail(createAgentApiRead());

    expect(screen.getByLabelText("Adresse email")).toHaveValue(
      "agent@finistere.gouv.fr"
    );
    expect(
      screen.getByText("Dernière connexion : 02/11/2026")
    ).toBeInTheDocument();
  });

  it("signale un compte qui ne s'est jamais connecté", () => {
    renderDetail(createAgentApiRead({ lastConnection: null }));

    expect(screen.getByText("Jamais connecté")).toBeInTheDocument();
  });

  it("n'annonce que la lecture nationale pour un périmètre national", () => {
    const national = createPerimeterApiRead({
      id: 1,
      name: "Administration centrale",
      scope: "NATIONAL",
      zoneKey: null,
      zoneLabel: "National",
      zoneName: null,
    });
    render(
      <FetchStateProvider>
        <AccountDetail
          agent={createAgentApiRead({
            status: "ACTIVATED",
            perimeter: national,
          })}
          perimeters={[national]}
          zones={[]}
        />
      </FetchStateProvider>
    );

    expect(screen.getByText("Voir")).toBeInTheDocument();
    expect(screen.queryByText("Administrer")).not.toBeInTheDocument();
  });

  it("signale qu'un périmètre sans zone valide ne donne aucun droit d'administration", () => {
    const noZone = createPerimeterApiRead({
      id: 9,
      name: "Périmètre incomplet",
      scope: null,
      zoneKey: null,
      zoneLabel: "Sans zone",
      zoneName: null,
    });
    render(
      <FetchStateProvider>
        <AccountDetail
          agent={createAgentApiRead({ status: "ACTIVATED", perimeter: noZone })}
          perimeters={[finistere, noZone]}
          zones={[]}
        />
      </FetchStateProvider>
    );

    expect(screen.getByLabelText("Entité rattachement")).toHaveValue("9");
    expect(screen.queryByText("Administrer")).not.toBeInTheDocument();
    expect(
      screen.getByText(/ne donne aucun droit d’administration/)
    ).toBeInTheDocument();
  });
});
