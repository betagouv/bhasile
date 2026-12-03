import prisma from "@/lib/prisma";

import { perimeterSelect } from "../perimeters/perimeter.db.type";
import { agentAccountWhere } from "../users/user.db.type";

const agentSelect = {
  id: true,
  email: true,
  name: true,
  isActivated: true,
  deactivatedAt: true,
  lastConnection: true,
  perimeter: { select: perimeterSelect },
} as const;

export const findAgents = () =>
  prisma.user.findMany({
    where: agentAccountWhere,
    select: agentSelect,
  });

export const findAgentById = (id: number) =>
  prisma.user.findFirst({
    where: { id, ...agentAccountWhere },
    select: agentSelect,
  });

export const createActivatedAgent = (email: string, perimeterId: number) =>
  prisma.user.create({
    data: { email, perimeterId, isActivated: true },
    select: { id: true },
  });

export const activateAgent = (id: number, perimeterId: number) =>
  prisma.user.update({
    where: { id },
    data: { perimeterId, isActivated: true, deactivatedAt: null },
  });
