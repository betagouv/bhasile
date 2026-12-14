import { describe, expect, it } from "vitest";

import { groupByAlphabetical } from "@/utils/group.util";

describe("groupByAlphabetical", () => {
  it("regroupe les éléments par clé, dans l'ordre alphabétique français des clés", () => {
    const items = [
      { id: 1, key: "Structures" },
      { id: 2, key: "Établissements" },
      { id: 3, key: "Structures" },
    ];

    expect(groupByAlphabetical(items, (item) => item.key)).toEqual([
      { key: "Établissements", items: [items[1]] },
      { key: "Structures", items: [items[0], items[2]] },
    ]);
  });

  it("place la clé nulle en premier", () => {
    const items = [
      { id: 1, key: "Toutes les structures" },
      { id: 2, key: null },
    ];

    expect(
      groupByAlphabetical(items, (item) => item.key).map(({ key }) => key)
    ).toEqual([null, "Toutes les structures"]);
  });

  it("renvoie une liste vide sans élément", () => {
    expect(groupByAlphabetical([], () => "")).toEqual([]);
  });
});
