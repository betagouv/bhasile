import { screen, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import {
  clickIn as click,
  expectRequest,
  getHeadingSection,
  openDialog,
  renderWithFetchState,
} from "tests/test-utils/cockpit-admin-manager.helpers";
import { createAnnouncementApiRead } from "tests/test-utils/factories/announcement.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AnnouncementManager } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/annonces/_components/AnnouncementManager";
import { AnnouncementApiRead } from "@/schemas/api/announcement.schema";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
  usePathname: () => "/parametres/cockpit-admin/annonces",
}));

const announcements: AnnouncementApiRead[] = [
  createAnnouncementApiRead(),
  createAnnouncementApiRead({
    id: 2,
    content: "Maintenance prévue",
    startDate: new Date("2027-01-10T12:00:00.000Z"),
    endDate: null,
    status: "PROGRAMMEE",
  }),
];

const renderManager = (items: AnnouncementApiRead[] = announcements) =>
  renderWithFetchState(<AnnouncementManager announcements={items} />);

const openAddDialog = (user: UserEvent): Promise<HTMLElement> =>
  openDialog(user, "Ajouter une annonce", "Ajouter une annonce");

const openFromGroup = (
  user: UserEvent,
  group: string,
  action: string,
  dialogName: string
): Promise<HTMLElement> =>
  openDialog(user, action, dialogName, getHeadingSection(group));

describe("AnnouncementManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
  });

  it("signale l'absence d'annonce", () => {
    renderManager([]);

    expect(
      screen.getByText("Aucune annonce n’a été publiée.")
    ).toBeInTheDocument();
  });

  it("range les annonces par statut avec leur période", () => {
    renderManager();

    expect(
      within(getHeadingSection("En cours")).getByText(
        "Agents · Du 01/12/2026 au 31/12/2026"
      )
    ).toBeInTheDocument();
    expect(
      within(getHeadingSection("Programmées")).getByText(
        "Agents · À partir du 10/01/2027"
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Terminées" })
    ).not.toBeInTheDocument();
  });

  it("bloque l'enregistrement d'une date de fin antérieure à la date de début, puis crée l'annonce corrigée pour les destinataires choisis et rafraîchit la page", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openAddDialog(user);
    const endDate = within(dialog).getByLabelText(/Date de fin/);
    await user.type(within(dialog).getByLabelText(/Message/), "Nouveauté");
    await user.type(
      within(dialog).getByLabelText(/Date de début/),
      "2026-12-10"
    );
    await user.type(endDate, "2026-12-09");
    await click(user, dialog, "Enregistrer");

    expect(
      await within(dialog).findByText(
        "La date de fin ne peut pas précéder la date de début"
      )
    ).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();

    await user.clear(endDate);
    await user.click(within(dialog).getByLabelText("Opérateurs"));
    await click(user, dialog, "Enregistrer");

    await expectRequest("/api/announcements", "POST", {
      content: "Nouveauté",
      audience: "OPERATEURS",
      startDate: "2026-12-10T12:00:00.000Z",
      endDate: null,
    });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("modifie une annonce à partir de ses valeurs actuelles", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openFromGroup(
      user,
      "En cours",
      "Modifier",
      "Modifier l’annonce"
    );
    expect(within(dialog).getByLabelText(/Date de début/)).toHaveValue(
      "2026-12-01"
    );
    await user.clear(within(dialog).getByLabelText(/Date de fin/));
    await click(user, dialog, "Enregistrer");

    await expectRequest("/api/announcements/1", "PUT", {
      content: "La campagne d’actualisation est ouverte.",
      audience: "AGENTS",
      startDate: "2026-12-01T12:00:00.000Z",
      endDate: null,
    });
  });

  it("supprime une annonce après confirmation", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openFromGroup(
      user,
      "Programmées",
      "Supprimer",
      "Supprimer l’annonce"
    );
    await click(user, dialog, "Supprimer");

    await expectRequest("/api/announcements/2", "DELETE");
  });
});
