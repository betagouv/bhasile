import { ApiError, extractApiError } from "@/app/utils/api-error.util";
import {
  GlobalIndicatorsFormValues,
  SupportContactFormValues,
} from "@/schemas/forms/base/reporting.schema";

const sendReportingRequest = async (
  url: string,
  data: GlobalIndicatorsFormValues | SupportContactFormValues
): Promise<void> => {
  const response = await fetch(url, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
};

export const useReporting = () => {
  const updateGlobalIndicators = (
    globalIndicators: GlobalIndicatorsFormValues
  ): Promise<void> =>
    sendReportingRequest("/api/reporting/global-indicators", globalIndicators);

  const updateSupportContact = (
    id: number,
    supportContact: SupportContactFormValues
  ): Promise<void> =>
    sendReportingRequest(
      `/api/reporting/support-contacts/${id}`,
      supportContact
    );

  return { updateGlobalIndicators, updateSupportContact };
};
