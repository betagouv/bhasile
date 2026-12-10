import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  zSafeNumberNullish,
  zSafePositiveDecimalsNullish,
} from "@/app/utils/zodCustomFields";

const parse = (value: unknown) =>
  zSafePositiveDecimalsNullish().parse(value) as number | null | undefined;

describe("zSafePositiveDecimalsNullish", () => {
  it("renvoie null pour une chaîne vide ou uniquement composée de blancs", () => {
    expect(parse("")).toBeNull();
    expect(parse("   ")).toBeNull();
    expect(parse(" ")).toBeNull();
    expect(parse("\t")).toBeNull();
  });

  it("parse les nombres saisis au format français", () => {
    expect(parse("12 345,67")).toBe(12345.67);
    expect(parse("0,5")).toBe(0.5);
    expect(parse("0")).toBe(0);
  });

  it("laisse passer undefined", () => {
    expect(parse(undefined)).toBeUndefined();
  });
});

describe("zSafeNumberNullish", () => {
  const schema = zSafeNumberNullish(z.number().max(10));

  it("convertit les saisies au format français et ramène le vide à null", () => {
    expect(schema.parse("7,5")).toBe(7.5);
    expect(schema.parse("")).toBeNull();
    expect(schema.parse(undefined)).toBeUndefined();
  });

  it("applique les contraintes du schéma fourni", () => {
    expect(schema.safeParse("11").success).toBe(false);
  });

  it("rejette une valeur non numérique au lieu de l'ignorer", () => {
    expect(schema.safeParse("abc").success).toBe(false);
  });
});
