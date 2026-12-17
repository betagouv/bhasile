import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OperateurAccountCreateForm } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/OperateurAccountCreateForm";
import { OperateurAccountDetail } from "@/app/(authenticated)/(with-menu)/parametres/acces/_components/OperateurAccountDetail";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { ZoneOption } from "@/types/agent.type";
import { OperateurUserApiRead } from "@/types/operateur-user.type";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
  usePathname: () => "/parametres/acces/operateurs",
}));

const zones: ZoneOption[] = [
  { scope: "DEPARTEMENT", id: "75", name: "Paris" },
  { scope: "DEPARTEMENT", id: "92", name: "Hauts-de-Seine" },
  {
    scope: "REGION",
    id: "11",
    name: "Île-de-France",
    departementNumeros: ["75", "92"],
  },
];

const operateurUser: OperateurUserApiRead = {
  id: 30,
  email: "theo@adoma.fr",
  name: "Théo Roques",
  status: "ACTIVATED",
  operateur: { id: 4, name: "Adoma" },
  grants: [
    {
      scope: "DEPARTEMENT",
      role: "LECTEUR",
      departementNumero: "75",
      targetName: "Paris",
    },
  ],
  contactGrants: [],
  departementNumeros: ["75"],
  lastConnection: null,
};

const addGrant = async (
  user: UserEvent,
  scope: string,
  target: string | null,
  role: string
): Promise<void> => {
  await user.click(screen.getByRole("button", { name: "Ajouter un accès" }));
  await user.selectOptions(screen.getByLabelText("Permission"), role);
  await user.selectOptions(screen.getByLabelText("Échelle"), scope);
  if (target) {
    await user.selectOptions(screen.getByLabelText("Zone"), target);
  }
};

describe("comptes opérateur", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockImplementation((url: string) =>
      Promise.resolve(
        url.startsWith("/api/operateurs/suggestions")
          ? toJsonResponse(200, [{ id: 4, name: "Adoma" }])
          : url.startsWith("/api/structures")
            ? toJsonResponse(200, { structures: [] })
            : toJsonResponse(200, {})
      )
    );
  });

  describe("fiche", () => {
    const renderDetail = (overrides: Partial<OperateurUserApiRead> = {}) =>
      render(
        <FetchStateProvider>
          <OperateurAccountDetail
            operateurUser={{ ...operateurUser, ...overrides }}
            zones={zones}
          />
        </FetchStateProvider>
      );

    it("enregistre un changement de permission avec l'opérateur", async () => {
      const user = userEvent.setup();
      renderDetail();

      expect(
        screen.queryByRole("button", { name: "Enregistrer les accès" })
      ).not.toBeInTheDocument();
      await user.selectOptions(
        screen.getByLabelText("Permission sur Paris"),
        "EDITEUR"
      );
      await user.click(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      );

      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [
          { scope: "DEPARTEMENT", role: "EDITEUR", departementNumero: "75" },
        ],
      });
    });

    it("montre les structures d'un contact sans les rendre modifiables, et en fait un compte opérateur à l'ajout d'un accès", async () => {
      const user = userEvent.setup();
      renderDetail({
        status: "CONTACT",
        grants: [],
        contactGrants: [
          {
            scope: "STRUCTURE",
            role: "LECTEUR",
            structureId: 7,
            targetName: "PAR-0123",
          },
        ],
      });

      expect(screen.getByText("PAR-0123")).toBeInTheDocument();
      expect(
        screen.getByText("En tant que contact de la structure")
      ).toBeInTheDocument();
      expect(
        screen.queryByLabelText("Permission sur PAR-0123")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("Au moins un accès est requis")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Enregistrer les accès" })
      ).not.toBeInTheDocument();

      await addGrant(user, "DEPARTEMENT", "75", "LECTEUR");
      await user.click(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      );

      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [
          { scope: "DEPARTEMENT", role: "LECTEUR", departementNumero: "75" },
        ],
      });
    });

    it("refait simple contact un opérateur contact privé de tous ses accès", async () => {
      const user = userEvent.setup();
      renderDetail({
        contactGrants: [
          {
            scope: "STRUCTURE",
            role: "LECTEUR",
            structureId: 7,
            targetName: "PAR-0123",
          },
        ],
      });

      await user.click(
        screen.getByRole("button", { name: "Retirer cet accès" })
      );
      expect(
        screen.queryByText("Au moins un accès est requis")
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      );

      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [],
      });
    });

    it("ne valide pas sans accès la demande opérateur d'un contact", () => {
      renderDetail({
        status: "PENDING",
        grants: [],
        contactGrants: [
          {
            scope: "STRUCTURE",
            role: "LECTEUR",
            structureId: 7,
            targetName: "PAR-0123",
          },
        ],
      });

      expect(
        screen.getByText("Au moins un accès est requis")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Valider le compte" })
      ).toBeDisabled();
    });

    it("réactive un contact désactivé sans lui ajouter d'accès", async () => {
      const user = userEvent.setup();
      renderDetail({
        status: "DEACTIVATED",
        grants: [],
        contactGrants: [
          {
            scope: "STRUCTURE",
            role: "LECTEUR",
            structureId: 7,
            targetName: "PAR-0123",
          },
        ],
      });

      await user.click(
        screen.getByRole("button", { name: "Réactiver le compte" })
      );

      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [],
      });
    });

    it("signale un accès couvert par un droit plus large et bloque l'enregistrement", async () => {
      const user = userEvent.setup();
      renderDetail();

      await addGrant(user, "REGION", "11", "ADMIN");

      expect(screen.getByText(/déjà couvert/)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      ).toBeDisabled();
    });

    it("suggère un accès national quand les accès couvrent toutes les structures de l'opérateur", async () => {
      const user = userEvent.setup();
      mockFetch.mockImplementation(() =>
        Promise.resolve(
          toJsonResponse(200, {
            structures: [
              {
                id: 7,
                codeBhasile: "PAR-0123",
                departementAdministratif: "92",
                operateur: { id: 4, name: "Adoma" },
              },
            ],
          })
        )
      );
      renderDetail();

      expect(
        screen.queryByText(/couvrent toutes les structures/)
      ).not.toBeInTheDocument();
      await addGrant(user, "DEPARTEMENT", "92", "LECTEUR");

      expect(
        screen.getByText(/couvrent toutes les structures/)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      ).toBeEnabled();
    });

    it("garde en cours un accès identique à un accès existant, puis le valide quand l'existant est retiré", async () => {
      const user = userEvent.setup();
      renderDetail();

      await addGrant(user, "DEPARTEMENT", "75", "EDITEUR");
      expect(
        screen.getByText("Un accès porte déjà sur cette cible")
      ).toBeInTheDocument();
      expect(screen.getAllByLabelText(/^Permission sur/)).toHaveLength(1);

      await user.click(
        screen.getByRole("button", { name: "Retirer cet accès" })
      );

      expect(
        screen.queryByText(/Complétez ou retirez l’accès en cours/)
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      );
      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "ACTIVATED",
        operateurId: 4,
        grants: [
          { scope: "DEPARTEMENT", role: "EDITEUR", departementNumero: "75" },
        ],
      });
    });

    it("garde la notice des accès structure retirés après un retour au premier opérateur", async () => {
      const user = userEvent.setup();
      mockFetch.mockImplementation((url: string) =>
        Promise.resolve(
          url.startsWith("/api/operateurs/suggestions")
            ? toJsonResponse(200, [
                { id: 4, name: "Adoma" },
                { id: 5, name: "Coallia" },
              ])
            : toJsonResponse(200, { structures: [] })
        )
      );
      render(
        <FetchStateProvider>
          <OperateurAccountDetail
            operateurUser={{
              ...operateurUser,
              grants: [
                ...operateurUser.grants,
                {
                  scope: "STRUCTURE",
                  role: "LECTEUR",
                  structureId: 7,
                  targetName: "PAR-0123",
                },
              ],
            }}
            zones={zones}
          />
        </FetchStateProvider>
      );
      const chooseOperateur = async (search: string, name: string) => {
        await user.clear(screen.getByLabelText("Opérateur rattaché"));
        await user.type(screen.getByLabelText("Opérateur rattaché"), search);
        await user.click(await screen.findByText(name));
      };

      await chooseOperateur("Coa", "Coallia");
      await chooseOperateur("Ado", "Adoma");

      expect(
        screen.getByText(/accès aux structures de l’ancien opérateur/)
      ).toBeInTheDocument();
    });

    it("bloque l'enregistrement tant qu'un accès est incomplet", async () => {
      const user = userEvent.setup();
      renderDetail();

      await user.click(
        screen.getByRole("button", { name: "Retirer cet accès" })
      );
      await user.click(
        screen.getByRole("button", { name: "Ajouter un accès" })
      );

      expect(
        screen.getByText(/Complétez ou retirez l’accès en cours/)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Enregistrer les accès" })
      ).toBeDisabled();
    });

    it("désactive un compte actif après confirmation", async () => {
      const user = userEvent.setup();
      renderDetail();

      await user.click(
        screen.getByRole("button", { name: "Désactiver le compte de Bhasile" })
      );
      const dialog = screen.getByRole("dialog", {
        name: "Désactiver le compte",
      });
      await user.click(
        within(dialog).getByRole("button", { name: "Désactiver" })
      );

      await expectJsonRequest("/api/operateur-users/30", "PUT", {
        status: "DEACTIVATED",
      });
    });
  });

  it("crée un compte opérateur avec ses accès puis revient à la liste", async () => {
    const user = userEvent.setup();
    render(
      <FetchStateProvider>
        <OperateurAccountCreateForm
          zones={zones}
          initialEmail={null}
          backHref="/parametres/acces/operateurs"
        />
      </FetchStateProvider>
    );

    await user.type(screen.getByLabelText("Email"), "chloe@adoma.fr");
    await user.type(screen.getByLabelText("Opérateur"), "Ado");
    await user.click(await screen.findByText("Adoma"));
    await addGrant(user, "DEPARTEMENT", "92", "EDITEUR");

    expect(
      screen.getByText(/Toutes les structures du département/)
    ).toHaveTextContent("Hauts-de-Seine");

    await user.click(screen.getByRole("button", { name: "Créer le compte" }));

    await expectJsonRequest("/api/operateur-users", "POST", {
      email: "chloe@adoma.fr",
      operateurId: 4,
      grants: [
        { scope: "DEPARTEMENT", role: "EDITEUR", departementNumero: "92" },
      ],
    });
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith("/parametres/acces/operateurs")
    );
  });
});
