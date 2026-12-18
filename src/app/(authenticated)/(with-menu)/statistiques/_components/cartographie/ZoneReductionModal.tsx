"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { Tag } from "@codegouvfr/react-dsfr/Tag";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactElement, useEffect, useState } from "react";

import { parseCommaList } from "@/app/utils/string.util";
import { getZoneItems } from "@/app/utils/zone.util";

export const ZoneReductionModal = (): ReactElement => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [reduction, setReduction] = useState<ZoneReduction | null>(null);

  useEffect(() => {
    const zoneItems = getZoneItems(
      parseCommaList(searchParams.get("departements"))
    );
    const [keptItem] = zoneItems;
    if (zoneItems.length <= 1) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("departements", keptItem.departementNumeros.join(","));
    router.replace(`${pathname}?${params.toString()}`);
    setReduction({
      previousCount: zoneItems.length,
      keptLabel: keptItem.label,
    });
  }, [searchParams, pathname, router]);

  useEffect(() => {
    if (reduction) {
      zoneReductionModal.open();
    }
  }, [reduction]);

  return (
    <zoneReductionModal.Component
      title="Attention, le filtre Zone a été modifié."
      buttons={[{ doClosesModal: true, children: "J’ai compris" }]}
    >
      {reduction && (
        <>
          <div className="flex items-center justify-center gap-4 mb-4">
            <Tag small>{`${reduction.previousCount} filtres sélectionnés`}</Tag>
            <span
              className="fr-icon-arrow-right-line text-title-blue-france"
              aria-hidden="true"
            />
            <Tag small>{reduction.keptLabel}</Tag>
          </div>
          <p className="mb-0">
            Sur la vue cartographie, un seul filtre de zone peut être
            sélectionné. Nous en avons conservé un seul parmi votre sélection,
            veillez à ce que ce dernier soit adapté à votre recherche.
          </p>
        </>
      )}
    </zoneReductionModal.Component>
  );
};

const zoneReductionModal = createModal({
  id: "zone-reduction-modal",
  isOpenedByDefault: false,
});

type ZoneReduction = {
  previousCount: number;
  keptLabel: string;
};
