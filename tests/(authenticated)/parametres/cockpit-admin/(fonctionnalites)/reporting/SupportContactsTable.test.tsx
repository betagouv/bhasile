import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createSupportContactApiRead } from "tests/test-utils/factories/reporting.factory";
import {
  expectJsonRequest,
  installMockFetch,
  mockFetch,
  toJsonResponse,
} from "tests/test-utils/http.mock";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SupportContactsTable } from "@/app/(authenticated)/(with-menu)/parametres/cockpit-admin/(fonctionnalites)/reporting/_components/SupportContactsTable";
import { FetchStateProvider } from "@/contexts/FetchStateContext";
import { SupportContactApiRead } from "@/schemas/api/reporting.schema";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/parametres/cockpit-admin/reporting",
}));

const renderTable = (supportContacts: SupportContactApiRead[]) =>
  render(
    <FetchStateProvider>
      <SupportContactsTable supportContacts={supportContacts} />
    </FetchStateProvider>
  );

describe("SupportContactsTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installMockFetch();
    mockFetch.mockResolvedValue(toJsonResponse(200, null));
  });

  it("signale l'absence de mois à compléter", () => {
    renderTable([]);

    expect(
      screen.getByText("Aucun mois à compléter pour le moment.")
    ).toBeInTheDocument();
  });

  it("complète un mois créé par le cron", async () => {
    const user = userEvent.setup();
    renderTable([createSupportContactApiRead({ id: 7 })]);

    await user.click(
      screen.getByRole("button", { name: "Modifier novembre 2026" })
    );
    const dialog = screen.getByRole("dialog", {
      name: "Contacts support : novembre 2026",
    });
    await user.type(within(dialog).getByLabelText("Appels"), "3");
    await user.type(within(dialog).getByLabelText("Mails"), "12");
    await user.click(
      within(dialog).getByRole("button", { name: "Enregistrer" })
    );

    await expectJsonRequest("/api/reporting/support-contacts/7", "PUT", {
      phoneCallsCount: 3,
      emailsCount: 12,
      notes: null,
    });
  });
});
