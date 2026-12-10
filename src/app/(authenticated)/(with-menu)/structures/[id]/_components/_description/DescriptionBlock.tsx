"use client";

import Tabs from "@codegouvfr/react-dsfr/Tabs";
import { useRouter } from "next/navigation";
import { ReactElement, useState } from "react";

import { Block } from "@/app/components/common/Block";
import { useCanUpdateStructure } from "@/app/hooks/useCanUpdateStructure";
import { useStructureContext } from "@/contexts/StructureContext";
import { useCanDoOnStructure } from "@/hooks/useCanDoOnStructure";

import { Adresses } from "./Adresses";
import { AntennesAndContacts } from "./AntennesAndContacts";
import { Codes } from "./Codes";
import { General } from "./General";
import { Historique } from "./Historique";

export const DescriptionBlock = (): ReactElement => {
  const { structure } = useStructureContext();
  const router = useRouter();
  const canReadAdresses = useCanDoOnStructure(structure, "readAdresses");
  const canEditDescription = useCanDoOnStructure(
    structure,
    "updateDescription"
  );
  const canEditAdresses = useCanDoOnStructure(structure, "updateAdresses");
  const canEditContacts = useCanUpdateStructure(structure);

  const tabs = [
    {
      id: "general",
      label: "Général",
    },
    {
      id: "sites",
      label: structure.isMultiAntenne ? "Sites et contacts" : "Contacts",
    },
    {
      id: "codes",
      label: structure.isAutorisee ? "Codes DNA & FINESS" : "Codes DNA",
    },
    ...(canReadAdresses
      ? [
          {
            id: "adresses",
            label: "Adresses d'hébergement",
          },
        ]
      : []),
    {
      id: "historique",
      label: "Historique",
    },
  ];

  const [selectedTabId, setSelectedTabId] = useState<string>("general");

  return (
    <Block
      title="Description"
      iconClass="fr-icon-align-left"
      entity={structure}
      entityType="Structure"
      canEdit={canEditDescription || canEditAdresses}
      multipleEdit={[
        {
          label: (
            <span>
              Modifier{" "}
              <span className="italic">
                {canEditContacts
                  ? "Général, contacts et codes"
                  : "Général et codes"}
              </span>
            </span>
          ),
          onClick: () => {
            router.push(`/structures/${structure.id}/modification/description`);
          },
          isVisible: canEditDescription,
        },
        {
          label: (
            <span>
              Modifier <span className="italic">Adresses d’hébergement</span>
            </span>
          ),
          onClick: () => {
            router.push(`/structures/${structure.id}/modification/adresses`);
          },
          isVisible: canEditAdresses,
        },
      ]}
    >
      <Tabs
        selectedTabId={selectedTabId}
        tabs={tabs.map((tab) => ({
          tabId: tab.id,
          label: tab.label,
        }))}
        onTabChange={(tabId) => setSelectedTabId(tabId)}
        className="-mx-6.5 -mb-8.5"
      >
        {selectedTabId === "general" && <General />}
        {selectedTabId === "sites" && <AntennesAndContacts />}
        {selectedTabId === "codes" && <Codes />}
        {selectedTabId === "adresses" && <Adresses />}
        {selectedTabId === "historique" && <Historique />}
      </Tabs>
    </Block>
  );
};
