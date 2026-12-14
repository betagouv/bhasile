import { screen, within } from "@testing-library/react";
import userEvent, { UserEvent } from "@testing-library/user-event";
import {
  clickIn as click,
  expectRequest,
  getHeadingSection,
  openDialog,
  renderWithFetchState,
} from "tests/test-utils/cockpit-admin-manager.helpers";
import { createFaqDocumentApiRead } from "tests/test-utils/factories/faq-document.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FaqDocumentManager } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/documents-faq/_components/FaqDocumentManager";
import { LinkedFaqDocument } from "@/types/ressources.type";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/parametres/cockpit-admin/documents-faq",
}));

const faqDocuments: LinkedFaqDocument[] = [
  { ...createFaqDocumentApiRead(), href: "https://s3/arrete.odt" },
  {
    ...createFaqDocumentApiRead({
      id: 2,
      block: "Ressources",
      tab: "Webinaires",
      section: null,
      label: "Webinaire de lancement",
      url: "https://webinaire.gouv.fr",
      fileUpload: null,
    }),
    href: "https://webinaire.gouv.fr",
  },
];

const renderManager = (documents: LinkedFaqDocument[] = faqDocuments) =>
  renderWithFetchState(<FaqDocumentManager faqDocuments={documents} />);

const openAddDialog = (user: UserEvent): Promise<HTMLElement> =>
  openDialog(user, "Ajouter un document", "Ajouter un document");

describe("FaqDocumentManager", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 });
  });

  it("signale l'absence de document", () => {
    renderManager([]);

    expect(
      screen.getByText("La FAQ ne contient aucun document.")
    ).toBeInTheDocument();
  });

  it("range les documents sous leur bloc, leur onglet et leur section, sans proposer de les modifier", () => {
    renderManager();

    const section = getHeadingSection("Structures autorisées");
    expect(
      within(section).getByRole("link", { name: "Arrêté d’autorisation" })
    ).toHaveAttribute("href", "https://s3/arrete.odt");
    expect(within(section).getByText(/^ODT – /)).toBeInTheDocument();
    expect(getHeadingSection("Actes administratifs").contains(section)).toBe(
      true
    );
    expect(getHeadingSection("Modèles").contains(section)).toBe(true);
    expect(
      screen.queryByRole("button", { name: /Modifier|Renommer/ })
    ).not.toBeInTheDocument();
  });

  it("crée un lien externe dans un nouveau bloc, sans section", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openAddDialog(user);
    await user.type(
      within(dialog).getByRole("textbox", { name: "Nouveau bloc" }),
      "Guides"
    );
    await user.type(
      within(dialog).getByRole("textbox", { name: "Nouvel onglet" }),
      "Tutoriels"
    );
    await user.type(within(dialog).getByLabelText("Libellé"), "Prise en main");
    await user.click(
      within(dialog).getByRole("radio", { name: "Lien externe" })
    );
    await user.type(
      within(dialog).getByLabelText(/Adresse du lien/),
      "https://tutoriel.gouv.fr"
    );
    await click(user, dialog, "Enregistrer");

    await expectRequest("/api/faq/documents", "POST", {
      block: "Guides",
      tab: "Tutoriels",
      section: null,
      label: "Prise en main",
      url: "https://tutoriel.gouv.fr",
      fileUpload: null,
    });
  });

  it("exige un fichier pour enregistrer un document", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openAddDialog(user);
    await user.click(within(dialog).getByRole("radio", { name: "Modèles" }));
    await user.click(
      within(dialog).getByRole("radio", { name: "Actes administratifs" })
    );
    await user.type(within(dialog).getByLabelText("Libellé"), "Convention");
    await click(user, dialog, "Enregistrer");

    expect(
      await within(dialog).findAllByText("Ajoutez un fichier ou un lien")
    ).not.toHaveLength(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("ne propose que les onglets du bloc choisi", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openAddDialog(user);
    await user.click(within(dialog).getByRole("radio", { name: "Ressources" }));

    expect(
      within(dialog).getByRole("radio", { name: "Webinaires" })
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("radio", { name: "Actes administratifs" })
    ).not.toBeInTheDocument();
  });

  it("supprime un document après confirmation", async () => {
    const user = userEvent.setup();
    renderManager();

    const dialog = await openDialog(
      user,
      "Supprimer",
      "Supprimer le document",
      getHeadingSection("Structures autorisées")
    );
    await click(user, dialog, "Supprimer");

    await expectRequest("/api/faq/documents/1", "DELETE");
  });
});
