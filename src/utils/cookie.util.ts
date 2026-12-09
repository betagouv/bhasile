export const writeCookie = (
  name: string,
  value: string,
  maxAgeInSeconds?: number
): void => {
  const attributes = [`${name}=${value}`, "path=/", "samesite=lax"];
  if (maxAgeInSeconds !== undefined) {
    attributes.push(`max-age=${maxAgeInSeconds}`);
  }
  document.cookie = attributes.join("; ");
};
