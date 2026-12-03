import Image from "next/image";

import { ActiviteHistoriqueTable } from "@/app/components/activites/ActiviteHistoriqueTable";
import { ActiviteMotifsIndisponibilite } from "@/app/components/activites/ActiviteMotifsIndisponibilite";
import { ActivitePlaces } from "@/app/components/activites/ActivitePlaces";
import { endOfMonthUtcFromDate, formatDate } from "@/app/utils/date.util";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";

import { ActiviteStatsChart } from "./ActiviteStatsChart";

export const ActiviteBlock = ({ startMonth, endMonth }: Props) => {
  const { statistiques } = useStatistiquesContext();

  const lastMonthDate = statistiques.activite.byMonth.at(-1)?.date;

  return (
    <div className="bg-white pt-6 px-6 pb-8 border border-default-grey rounded-[10px] border-solid">
      <div className="flex justify-between items-start">
        <div className="flex">
          <span className="text-title-blue-france mr-3 fr-icon-team-line" />
          <h3 className="text-title-blue-france fr-h6 mb-12">Activité</h3>
        </div>
        <div className="flex items-center text-right">
          <span className="text-title-blue-france text-xs ">
            Données mensuelles de l’OFII
            <span className="italic block">
              mises à jour le{" "}
              {formatDate(
                lastMonthDate && endOfMonthUtcFromDate(new Date(lastMonthDate))
              )}
            </span>
          </span>
          <div className="relative h-9.5 w-17">
            <Image
              src="/ofii.avif"
              alt="Logo de l'OFII"
              fill
              sizes="(min-width: 91px)"
              loading="lazy"
            />
          </div>
        </div>
      </div>
      <h4 className="text-lg text-title-blue-france" id="indisponibilite-title">
        Indisponibilité
      </h4>
      <div className="flex pt-10 pb-16">
        <ActivitePlaces
          placesAutorisees={statistiques.activite.summary.placesEnregistreesDna}
          placesIndisponibles={
            statistiques.activite.summary.placesIndisponibles
          }
          placesDisponibles={statistiques.activite.summary.placesDisponibles}
          placesCaes={statistiques.activite.summary.placesCaes}
        />
        <div className="pl-20 w-100">
          <ActiviteMotifsIndisponibilite
            desinsectisation={
              statistiques.activite.summary.motifsIndisponibilite
                .desinsectisation
            }
            remiseEnEtat={
              statistiques.activite.summary.motifsIndisponibilite.remiseEnEtat
            }
            sousOccupation={
              statistiques.activite.summary.motifsIndisponibilite.sousOccupation
            }
            travaux={
              statistiques.activite.summary.motifsIndisponibilite.travaux
            }
          />
        </div>
      </div>
      <h4 className="text-lg text-title-blue-france">
        Indisponibilité et présence indue
      </h4>
      <div className="pb-16">
        <ActiviteStatsChart startMonth={startMonth} endMonth={endMonth} />
      </div>
      <h4 className="text-lg text-title-blue-france">Tableau de données</h4>
      <ActiviteHistoriqueTable
        activites={statistiques.activite.byMonth}
        startMonth={startMonth}
        endMonth={endMonth}
      />
    </div>
  );
};

type Props = {
  startMonth?: string;
  endMonth?: string;
};
