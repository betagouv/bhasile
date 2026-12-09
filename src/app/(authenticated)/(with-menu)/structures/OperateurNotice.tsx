"use client";

import { ReactElement, useState } from "react";

import { CustomNotice } from "@/app/components/common/CustomNotice";
import {
  ONE_YEAR_IN_SECONDS,
  OPERATEUR_NOTICE_CLOSED_COOKIE,
  OPERATEUR_NOTICE_HIDDEN_COOKIE,
} from "@/constants";
import { writeCookie } from "@/utils/cookie.util";

export const OperateurNotice = (): ReactElement | null => {
  const [isHiddenForOneYear, setIsHiddenForOneYear] = useState(false);

  const hideForOneYear = () => {
    writeCookie(OPERATEUR_NOTICE_HIDDEN_COOKIE, "1", ONE_YEAR_IN_SECONDS);
    setIsHiddenForOneYear(true);
  };

  const closeUntilNextSession = () => {
    writeCookie(OPERATEUR_NOTICE_CLOSED_COOKIE, "1");
  };

  if (isHiddenForOneYear) {
    return null;
  }

  return (
    <CustomNotice
      severity="info"
      className="rounded-none [&_.fr-notice\_\_body]:items-center [&_.fr-notice\_\_desc]:text-default-info!"
      onClose={closeUntilNextSession}
      description={
        <span className="flex items-center gap-6">
          <span>
            Vous avez accès aux structures{" "}
            <strong>
              finalisées par les agents, pour lesquelles vous êtes défini·e
              comme contact
            </strong>{" "}
            et/ou <strong>relevant de votre périmètre géographique</strong>. Il
            se peut que certaines fermetures/transformations n’aient pas encore
            été renseignées ici. Si vous notez des manques ou erreurs,
            rapprochez-vous des agent·es de votre DDETS.
          </span>
          <button
            type="button"
            className="shrink-0 whitespace-nowrap text-title-blue-france underline underline-offset-4 hover:decoration-2 hover:bg-transparent active:bg-transparent"
            onClick={hideForOneYear}
          >
            Ne plus afficher
          </button>
        </span>
      }
    />
  );
};
