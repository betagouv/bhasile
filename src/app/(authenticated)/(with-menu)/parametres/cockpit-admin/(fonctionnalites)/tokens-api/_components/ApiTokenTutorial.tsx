import Accordion from "@codegouvfr/react-dsfr/Accordion";
import { ReactElement, ReactNode } from "react";

import { ExternalLink } from "@/app/components/common/ExternalLink";
import { ApiTokenName } from "@/generated/prisma/enums";
import {
  EIG_DEMARCHE_NUMBER,
  HUDA_CADA_DEMARCHE_NUMBER,
} from "@/lib/demarches-numeriques";

export const ApiTokenTutorial = ({ name }: Props): ReactElement => (
  <Accordion label="Comment générer un nouveau token ?" className="mb-6">
    <ol>{API_TOKEN_TUTORIALS[name]}</ol>
  </Accordion>
);

const SCALINGO_EGRESS_LINK = (
  <ExternalLink
    title="adresses IP de sortie de Scalingo"
    url="https://doc.scalingo.com/platform/networking/public/egress"
  />
);

const API_TOKEN_TUTORIALS: Record<ApiTokenName, ReactNode> = {
  DEMARCHES_NUMERIQUES: (
    <>
      <li>
        Sur{" "}
        <ExternalLink
          title="son profil Démarche Numérique"
          url="https://demarche.numerique.gouv.fr/profil"
        />
        , avec un compte administrateur des deux démarches : « Créer un nouveau
        jeton ».
      </li>
      <li>
        Privilèges : « certaines de mes démarches », EIG
        {` (n° ${EIG_DEMARCHE_NUMBER}) `}et HUDA → CADA
        {` (n° ${HUDA_CADA_DEMARCHE_NUMBER})`}, puis « de lire uniquement ».
      </li>
      <li>
        Filtrage réseau : « Saisie manuelle des réseaux autorisés », avec les{" "}
        {SCALINGO_EGRESS_LINK} de la région de l’application. Pas de détection
        automatique : elle n’autorise qu’une des adresses de Scalingo.
      </li>
      <li>
        Durée de vie au choix : reporter sa date de fin dans « Date d’expiration
        » ci-dessous.
      </li>
      <li>
        Copier le jeton, qui ne sera plus affiché, puis le coller ci-dessous.
        Une fois enregistré, supprimer l’ancien jeton sur Démarche Numérique.
      </li>
    </>
  ),
  BREVO: (
    <>
      <li>
        Sur{" "}
        <ExternalLink
          title="les clés API de Brevo"
          url="https://app.brevo.com/settings/keys/api"
        />{" "}
        : « Générer une nouvelle clé API ».
      </li>
      <li>
        Copier la clé, qui commence par <code>xkeysib-</code> et ne sera plus
        affichée, puis la coller ci-dessous. Brevo ne fixe pas de date
        d’expiration.
      </li>
      <li>
        Si Brevo bloque les adresses IP inconnues, vérifier que les{" "}
        {SCALINGO_EGRESS_LINK} figurent dans{" "}
        <ExternalLink
          title="ses IP autorisées"
          url="https://app.brevo.com/security/authorised_ips"
        />
        .
      </li>
      <li>Une fois enregistrée, supprimer l’ancienne clé dans Brevo.</li>
    </>
  ),
};

type Props = {
  name: ApiTokenName;
};
