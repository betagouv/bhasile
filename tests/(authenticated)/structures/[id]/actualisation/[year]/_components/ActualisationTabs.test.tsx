import { screen } from "@testing-library/react";
import {
  createNationalAgent,
  createSessionGrant,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { createStructure } from "tests/test-utils/structure.factory";
import { renderWithStructurePageProviders } from "tests/test-utils/structure-page-test.helpers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ActualisationTabs } from "@/app/(authenticated)/(with-menu)/structures/[id]/actualisation/[year]/_components/ActualisationTabs";
import { SessionUser } from "@/types/global";

const operateurEditeur = createSessionUser({
  operateurId: 1,
  grants: [createSessionGrant({ departementNumeros: ["75"] })],
});

describe("ActualisationTabs", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rend cliquables à un opérateur éditeur les étapes qui lui sont ouvertes", () => {
    renderTabs(operateurEditeur);

    expect(getTabLink("Places")).toHaveAttribute(
      "href",
      "/structures/42/actualisation/2026/01-places"
    );
    expect(getTabLink("Documents")).toHaveAttribute(
      "href",
      "/structures/42/actualisation/2026/02-documents-financiers"
    );
  });

  it.each(["Analyse", "Actes"])(
    "grise pour un opérateur éditeur l'étape %s",
    (title) => {
      renderTabs(operateurEditeur);

      expect(getTabLink(title)).toBeNull();
      expect(getTab(title)).toHaveAttribute("aria-disabled", "true");
    }
  );

  it("rend toutes les étapes cliquables pour un agent", () => {
    renderTabs(createNationalAgent());

    expect(screen.getAllByRole("link")).toHaveLength(4);
  });
});

const renderTabs = (user: SessionUser) =>
  renderWithStructurePageProviders(
    createStructure({ id: 42 }),
    <ActualisationTabs currentStep="01-places" year={2026} />,
    user
  );

const getTab = (title: string) =>
  screen.getByText(title, { exact: false }).closest("a, div[aria-disabled]");

const getTabLink = (title: string) =>
  screen.getByText(title, { exact: false }).closest("a");
