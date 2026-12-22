import { Announcement } from "@/generated/prisma/client";
import { AnnouncementAudience } from "@/generated/prisma/enums";

const addDaysToNow = (days: number): Date =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const createAnnouncementsList = (): Omit<Announcement, "id">[] => [
  {
    content: `La date limite pour l’initialisation des structures dans l’outil Bhasile est prévue au **31/08/2026**. Passé cette date, ce sont les agents qui seront responsables de la saisie de l’ensemble des données des structures non initialisées.`,
    audience: AnnouncementAudience.TOUS,
    startDate: addDaysToNow(-2),
    endDate: addDaysToNow(20),
    createdAt: addDaysToNow(-2),
  },
  {
    content: `La maintenance planifiée est terminée. Merci de votre patience.`,
    audience: AnnouncementAudience.AGENTS,
    startDate: null,
    endDate: null,
    createdAt: addDaysToNow(-10),
  },
  {
    content: `Les opérateurs peuvent désormais consulter leur tableau de bord.`,
    audience: AnnouncementAudience.OPERATEURS,
    startDate: null,
    endDate: null,
    createdAt: addDaysToNow(-1),
  },
  {
    content: `Cette annonce ne s'affiche pas.`,
    audience: AnnouncementAudience.AGENTS,
    startDate: addDaysToNow(-30),
    endDate: addDaysToNow(-5),
    createdAt: addDaysToNow(-30),
  },
];
