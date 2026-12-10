import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { findAgents } from "@/app/api/agents/agent.repository";
import { findOperateurUsers } from "@/app/api/operateur-users/operateur-user.repository";
import {
  findUnassignedAccounts,
  findUnassignedPendingAccountById,
  findUsersWithGrantsOnStructure,
} from "@/app/api/users/user.repository";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

describe("user repository", () => {
  const testId = randomUUID();
  let structureId: number;
  let perimeterIds: number[];
  let perimeterUserId: number;
  let deactivatedUserId: number;
  let structureUserId: number;
  let otherDepartementUserId: number;

  beforeAll(async () => {
    const structure = await prisma.structure.create({
      data: {
        codeBhasile: `BHA-USER-TEST-${testId}`,
        departementAdministratif: "50",
      },
    });
    structureId = structure.id;
    const [manche, calvados] = await Promise.all(
      ["50", "14"].map((departementNumero) =>
        prisma.perimeter.create({
          data: {
            name: `DDETS ${departementNumero} ${testId}`,
            grants: {
              create: {
                role: AccessRole.ADMIN,
                scope: GrantScope.DEPARTEMENT,
                departementNumero,
              },
            },
          },
        })
      )
    );
    perimeterIds = [manche.id, calvados.id];
    const perimeterUser = await prisma.user.create({
      data: {
        email: `perimeter-${testId}@manche.gouv.fr`,
        perimeterId: manche.id,
        isActivated: true,
      },
    });
    perimeterUserId = perimeterUser.id;
    const deactivatedUser = await prisma.user.create({
      data: {
        email: `deactivated-${testId}@manche.gouv.fr`,
        perimeterId: manche.id,
        isActivated: false,
        deactivatedAt: new Date(),
      },
    });
    deactivatedUserId = deactivatedUser.id;
    const structureUser = await prisma.user.create({
      data: {
        email: `structure-${testId}@test.fr`,
        isActivated: true,
        grants: {
          create: {
            role: AccessRole.EDITEUR,
            scope: GrantScope.STRUCTURE,
            structureId,
          },
        },
      },
    });
    structureUserId = structureUser.id;
    const otherDepartementUser = await prisma.user.create({
      data: {
        email: `calvados-${testId}@calvados.gouv.fr`,
        perimeterId: calvados.id,
        isActivated: true,
      },
    });
    otherDepartementUserId = otherDepartementUser.id;
  });

  afterAll(async () => {
    const userIds = [
      perimeterUserId,
      deactivatedUserId,
      structureUserId,
      otherDepartementUserId,
    ];
    await prisma.grant.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.perimeter.deleteMany({ where: { id: { in: perimeterIds } } });
    await prisma.structure.delete({ where: { id: structureId } });
    await prisma.$disconnect();
  });

  it("renvoie les utilisateurs activés dont le périmètre ou un binôme porte sur le département ou la structure", async () => {
    const users = await findUsersWithGrantsOnStructure({
      structureId,
      departementNumero: "50",
    });
    const userIds = users.map((user) => user.id);

    expect(userIds).toContain(perimeterUserId);
    expect(userIds).toContain(structureUserId);
    expect(userIds).not.toContain(deactivatedUserId);
    expect(userIds).not.toContain(otherDepartementUserId);
  });

  describe("listes des comptes", () => {
    let accountIds: Record<string, number>;
    let operateurId: number;

    beforeAll(async () => {
      const operateur = await prisma.operateur.create({
        data: { name: `OP-USER-TEST-${testId}` },
      });
      operateurId = operateur.id;
      const refusedAt = new Date();
      const accounts = {
        pending: {},
        refused: { deactivatedAt: refusedAt },
        agentRequest: { perimeterId: perimeterIds[0] },
        refusedAgentRequest: {
          perimeterId: perimeterIds[0],
          deactivatedAt: refusedAt,
        },
        operateurRequest: { operateurId },
      };
      accountIds = Object.fromEntries(
        await Promise.all(
          Object.entries(accounts).map(async ([key, data]) => {
            const user = await prisma.user.create({
              data: {
                email: `${key}-${testId}@test.fr`,
                isActivated: false,
                ...data,
              },
            });
            return [key, user.id];
          })
        )
      );
    });

    afterAll(async () => {
      await prisma.user.deleteMany({
        where: { id: { in: Object.values(accountIds) } },
      });
      await prisma.operateur.delete({ where: { id: operateurId } });
    });

    const listedKeys = (users: { id: number }[]): string[] => {
      const ids = users.map(({ id }) => id);
      return Object.keys(accountIds).filter((key) =>
        ids.includes(accountIds[key])
      );
    };

    it("liste les utilisateurs sans accès, désactivés compris", async () => {
      expect(listedKeys(await findUnassignedAccounts())).toEqual([
        "pending",
        "refused",
      ]);
    });

    it("liste parmi les opérateurs les comptes opérateur et les utilisateurs sans accès, contacts possibles", async () => {
      expect(listedKeys(await findOperateurUsers())).toEqual([
        "pending",
        "refused",
        "operateurRequest",
      ]);
    });

    it("liste parmi les agents les demandes agent, refusées comprises", async () => {
      expect(listedKeys(await findAgents())).toEqual([
        "agentRequest",
        "refusedAgentRequest",
      ]);
    });

    it("ne trouve au refus que l'utilisateur sans accès en attente", async () => {
      const found = await Promise.all(
        Object.values(accountIds).map(findUnassignedPendingAccountById)
      );

      expect(listedKeys(found.flatMap((user) => (user ? [user] : [])))).toEqual(
        ["pending"]
      );
    });
  });
});
