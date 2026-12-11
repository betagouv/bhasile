import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

import { DSFR_HEAD_STYLESHEET } from "@/lib/dsfr/dsfrHeadStylesheet";

const require = createRequire(import.meta.url);

const readDsfrHeadSource = () =>
  readFileSync(
    require.resolve("@codegouvfr/react-dsfr/next-app-router/DsfrHead.js"),
    "utf8"
  );

describe("DSFR_HEAD_STYLESHEET", () => {
  it("correspond à la feuille de style que DsfrHead importe, neutralisée par l'alias Turbopack", () => {
    expect(readDsfrHeadSource()).toContain(`import "${DSFR_HEAD_STYLESHEET}"`);
  });
});
