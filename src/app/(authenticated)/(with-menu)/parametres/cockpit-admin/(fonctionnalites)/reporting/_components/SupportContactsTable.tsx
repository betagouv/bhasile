"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { Table } from "@codegouvfr/react-dsfr/Table";
import { ReactElement } from "react";

import { EmptyCell } from "@/app/components/common/EmptyCell";
import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { formatMonthLabel } from "@/app/utils/date.util";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useModalTarget } from "@/hooks/useModalTarget";
import { SupportContactApiRead } from "@/schemas/api/reporting.schema";
import { SupportContactFormValues } from "@/schemas/forms/base/reporting.schema";
import { FetchState } from "@/types/fetch-state.type";
import { sendCockpitRequest } from "@/utils/cockpit-admin.util";

import {
  SupportContactModal,
  supportContactModal,
} from "./SupportContactModal";

export const SupportContactsTable = ({
  supportContacts,
}: Props): ReactElement => {
  const { getFetchState } = useFetchState();
  const modal = useModalTarget<SupportContactApiRead>(supportContactModal);
  const { mutate: saveSupportContact } = useSaveMutation(
    SUPPORT_CONTACT_SAVE_KEY,
    (id: number, values: SupportContactFormValues) =>
      sendCockpitRequest(`/api/reporting/support-contacts/${id}`, "PUT", values)
  );

  const submitSupportContact = async (
    id: number,
    values: SupportContactFormValues
  ): Promise<boolean> => (await saveSupportContact(id, values)) !== null;

  return (
    <section>
      <h3 className="fr-h6 text-title-blue-france">Contacts support</h3>
      {supportContacts.length === 0 ? (
        <p className="text-mention-grey">
          Aucun mois à compléter pour le moment.
        </p>
      ) : (
        <Table
          bordered
          className="full-width-table [&_th:last-child]:w-auto! [&_th:nth-child(4)]:w-full! [&_td]:whitespace-nowrap [&_td:nth-child(4)]:whitespace-normal"
          caption="Contacts support"
          noCaption
          headers={["Mois", "Appels", "Mails", "Notes", "Actions"]}
          data={supportContacts.map((supportContact) => [
            formatMonthLabel(supportContact.month),
            supportContact.phoneCallsCount ?? <EmptyCell />,
            supportContact.emailsCount ?? <EmptyCell />,
            supportContact.notes ?? <EmptyCell />,
            <Button
              key={supportContact.id}
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-edit-line"
              onClick={() => modal.open(supportContact)}
              nativeButtonProps={{
                "aria-label": `Modifier ${formatMonthLabel(supportContact.month)}`,
              }}
            >
              Modifier
            </Button>,
          ])}
        />
      )}
      <SupportContactModal
        supportContact={modal.target}
        openCount={modal.openCount}
        isSaving={
          getFetchState(SUPPORT_CONTACT_SAVE_KEY) === FetchState.LOADING
        }
        onSubmit={submitSupportContact}
      />
    </section>
  );
};

const SUPPORT_CONTACT_SAVE_KEY = "support-contact-save";

type Props = {
  supportContacts: SupportContactApiRead[];
};
