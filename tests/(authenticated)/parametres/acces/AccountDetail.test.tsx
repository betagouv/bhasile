import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createAgentApiRead,
  createMorbihanPerimeterApiRead,
  createNationalPerimeterApiRead,
  createPerimeterApiRead,
} from "tests/test-utils/factories/agent.factory";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountDetail } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/AccountDetail";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { AgentApiRead, PerimeterApiRead } from "@/types/agent.type";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/parametres/acces/12",
}));

const finistere = createPerimeterApiRead();
const morbihan = createMorbihanPerimeterApiRead();

const renderDetail = (
  agent: AgentApiRead,
  perimeters: PerimeterApiRead[] = [finistere, morbihan]
) =>
  render(
    <FetchStateProvider>
      <AccountDetail agent={agent} perimeters={perimeters} zones={[]} />
    </FetchStateProvider>
  );

const expectAccessRequest = (body: unknown): Promise<void> =>
  expectJsonRequest("/api/agents/12", "PUT", body);

describe("AccountDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, {}));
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
    const dialog = screen.getByRole("dialog", { name: "Désactiver le compte" });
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

  it.each([
    ["2026-11-02T09:00:00.000Z", "Dernière connexion : 02/11/2026"],
    [null, "Jamais connecté"],
  ])(
    "affiche l'email verrouillé et la dernière connexion (%s)",
    (lastConnection, expected) => {
      renderDetail(createAgentApiRead({ lastConnection }));

      expect(screen.getByLabelText("Adresse email")).toHaveValue(
        "agent@finistere.gouv.fr"
      );
      expect(screen.getByText(expected)).toBeInTheDocument();
    }
  );

  it("n'annonce que la lecture nationale pour un périmètre national", () => {
    const national = createNationalPerimeterApiRead();
    renderDetail(
      createAgentApiRead({ status: "ACTIVATED", perimeter: national }),
      [national]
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
    renderDetail(
      createAgentApiRead({ status: "ACTIVATED", perimeter: noZone }),
      [finistere, noZone]
    );

    expect(screen.getByLabelText("Entité rattachement")).toHaveValue("9");
    expect(screen.queryByText("Administrer")).not.toBeInTheDocument();
    expect(
      screen.getByText(/ne donne aucun droit d’administration/)
    ).toBeInTheDocument();
  });
});
