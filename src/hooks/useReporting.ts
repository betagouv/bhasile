import {
  GlobalIndicatorsFormValues,
  SupportContactFormValues,
} from "@/schemas/forms/base/reporting.schema";
import { sendJsonRequest } from "@/utils/api-request.util";

export const useReporting = () => {
  const updateGlobalIndicators = async (
    globalIndicators: GlobalIndicatorsFormValues
  ): Promise<void> => {
    await sendJsonRequest(
      "/api/reporting/global-indicators",
      "PUT",
      globalIndicators
    );
  };

  const updateSupportContact = async (
    id: number,
    supportContact: SupportContactFormValues
  ): Promise<void> => {
    await sendJsonRequest(
      `/api/reporting/support-contacts/${id}`,
      "PUT",
      supportContact
    );
  };

  return { updateGlobalIndicators, updateSupportContact };
};
