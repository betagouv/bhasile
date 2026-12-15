import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import { CockpitSection } from "@/types/cockpit-admin.type";

export const COCKPIT_ADMIN_URL = "/parametres/cockpit-admin";

export const COCKPIT_SECTIONS: CockpitSection[] = [
  {
    title: "Imports et modifications de données",
    features: [
      {
        title: "Import OFII",
        description:
          "Charger le fichier mensuel de l’OFII pour mettre à jour le référentiel des structures et leur activité.",
        icon: "fr-icon-upload-2-line",
        href: `${COCKPIT_ADMIN_URL}/import-ofii`,
        isEnabled: true,
      },
      {
        title: "Import RMU",
        description:
          "Charger le fichier de suivi RMU pour mettre à jour les données par département.",
        icon: "fr-icon-upload-2-line",
        href: `${COCKPIT_ADMIN_URL}/import-rmu`,
        isEnabled: true,
      },
      {
        title: "Données de reporting",
        description:
          "Renseigner le budget, les notes de satisfaction et les contacts support mensuels.",
        icon: "fr-icon-line-chart-line",
        href: `${COCKPIT_ADMIN_URL}/reporting`,
        isEnabled: true,
      },
    ],
  },
  {
    title: "Campagnes",
    features: [
      {
        title: "Annonces",
        description:
          "Publier, modifier ou retirer les messages affichés aux utilisateurs.",
        icon: "fr-icon-megaphone-line",
        href: `${COCKPIT_ADMIN_URL}/annonces`,
        isEnabled: true,
      },
      {
        title: "Campagne d’actualisation",
        description:
          "Ouvrir la campagne d’actualisation de l’année et fixer sa date limite.",
        icon: "fr-icon-survey-line",
        href: `${COCKPIT_ADMIN_URL}/actualisation`,
        isEnabled: false,
      },
      {
        title: "Passage à l’année suivante",
        description: "Faire avancer les années ouvertes à la saisie.",
        icon: "fr-icon-calendar-event-line",
        href: `${COCKPIT_ADMIN_URL}/millesimes`,
        isEnabled: false,
      },
    ],
  },
  {
    title: "FAQ",
    features: [
      {
        title: "Questions de la FAQ",
        description:
          "Ajouter, modifier ou supprimer les questions de la page Modèles et ressources.",
        icon: "fr-icon-question-answer-line",
        href: `${COCKPIT_ADMIN_URL}/faq`,
        isEnabled: true,
      },
      {
        title: "Documents de la FAQ",
        description:
          "Ajouter ou supprimer les documents téléchargeables de la page Modèles et ressources.",
        icon: "fr-icon-file-text-line",
        href: `${COCKPIT_ADMIN_URL}/documents-faq`,
        isEnabled: true,
      },
    ],
  },
  {
    title: "Intégrations",
    features: [
      {
        title: "Tokens d’API",
        description:
          "Remplacer les tokens des services externes utilisés par les tâches automatiques : Démarche Numérique, Brevo.",
        icon: "fr-icon-lock-line",
        href: `${COCKPIT_ADMIN_URL}/tokens-api`,
        isEnabled: true,
      },
    ],
  },
  {
    title: "Utilisateurs",
    features: [
      {
        title: "Comptes et accès",
        description:
          "Créer, valider ou désactiver les comptes des services de l’État et des opérateurs, et gérer leurs accès.",
        icon: "fr-icon-team-line",
        href: ACCESS_MANAGEMENT_PAGE,
        isEnabled: true,
      },
    ],
  },
];
