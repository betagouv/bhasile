// Pousse les agents, et les opérateurs et contacts déjà connectés, dans la liste Brevo
// Usage: yarn script brevo-push-users

import "dotenv/config";

import {
  hasOwnAccess,
  pushContactsToBrevo,
  toBrevoContact,
} from "scripts/utils/brevo.util";

import { getContactStructuresByEmail } from "@/app/api/contacts/contact.service";
import { withContactStructures } from "@/app/api/contacts/contact.util";
import {
  grantSelect,
  perimeterSelect,
  unassignedPendingAccountWhere,
} from "@/app/api/users/user.db.type";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

const hasBeenActivatedWhere = {
  OR: [{ isActivated: true }, { deactivatedAt: { not: null } }],
} satisfies Prisma.UserWhereInput;

const run = async () => {
  try {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          {
            ...hasBeenActivatedWhere,
            operateurId: null,
            perimeterId: { not: null },
          },
          {
            ...hasBeenActivatedWhere,
            operateurId: { not: null },
            lastConnection: { not: null },
          },
          { ...unassignedPendingAccountWhere, lastConnection: { not: null } },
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

    const structuresByEmail = await getContactStructuresByEmail(
      users.map(({ email }) => email)
    );
    const contacts = withContactStructures(
      users,
      structuresByEmail,
      hasOwnAccess
    ).map(({ user, contactStructures }) =>
      toBrevoContact(user, contactStructures)
    );

    console.log(`👥 ${contacts.length} utilisateurs à synchroniser vers Brevo`);

    await pushContactsToBrevo(contacts);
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
