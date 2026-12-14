import { ApiError, extractApiError } from "@/app/utils/api-error.util";
import { COCKPIT_SECTIONS } from "@/config/cockpit-admin.config";
import { CockpitFeature } from "@/types/cockpit-admin.type";

export const findCockpitFeature = (pathname: string): CockpitFeature | null =>
  COCKPIT_SECTIONS.flatMap((section) => section.features).find(
    (feature) =>
      pathname === feature.href || pathname.startsWith(`${feature.href}/`)
  ) ?? null;

export const sendCockpitRequest = async (
  url: string,
  method: "POST" | "PUT" | "DELETE",
  data?: object
): Promise<void> => {
  const response = await fetch(url, {
    method,
    body: data && JSON.stringify(data),
  });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
};
