// Pousse les agents et les opérateurs déjà connectés dans la liste Brevo
// Usage: yarn script brevo-push-users

import "dotenv/config";

import { pushContactsToBrevo, toBrevoContact } from "scripts/utils/brevo.util";

import { grantSelect, perimeterSelect } from "@/app/api/users/user.db.type";
import prisma from "@/lib/prisma";

const run = async () => {
  try {
    const users = await prisma.user.findMany({
      where: {
        AND: [
          { OR: [{ isActivated: true }, { deactivatedAt: { not: null } }] },
          {
            OR: [
              { operateurId: null, perimeterId: { not: null } },
              { operateurId: { not: null }, lastConnection: { not: null } },
            ],
          },
        ],
      },
      select: {
        email: true,
        operateurId: true,
        operateur: { select: { name: true } },
        lastConnection: true,
        createdAt: true,
        isActivated: true,
        deactivatedAt: true,
        grants: { select: grantSelect },
        perimeter: { select: perimeterSelect },
      },
    });

    console.log(`👥 ${users.length} utilisateurs à synchroniser vers Brevo`);

    await pushContactsToBrevo(users.map(toBrevoContact));
  } catch (error) {
    console.error(
      "❌ Erreur lors de la synchronisation des utilisateurs vers Brevo",
      error
    );
    throw error;
  } finally {
    await prisma.$disconnect();
  }
};

run();
