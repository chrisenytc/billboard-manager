export const websiteNameMaxLength = 80;
export const websiteDomainMaxLength = 253;

const domainPattern =
  /^(?:localhost|localhost:\d{1,5}|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?)$/;

export type WebsiteFieldErrors = {
  name?: string;
  domain?: string;
};

/**
 * Stores a domain with no scheme and no path.
 *
 * `billboardVisitUrl` adds `http` for localhost and `https` for everything
 * else. Keeping a scheme here would produce a double scheme in the QR code.
 *
 * @param value - Domain as typed, possibly with a scheme or path.
 */
export function normalizeWebsiteDomain(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
}

export function websiteFieldErrors(input: {
  name: string;
  domain: string;
}): WebsiteFieldErrors {
  const name = input.name.trim();
  const domain = normalizeWebsiteDomain(input.domain);
  const fieldErrors: WebsiteFieldErrors = {};

  if (name.length === 0) {
    fieldErrors.name = "Enter a name.";
  } else if (name.length > websiteNameMaxLength) {
    fieldErrors.name = "Use 80 characters or fewer.";
  }

  if (domain.length === 0) {
    fieldErrors.domain = "Enter a domain.";
  } else if (!domainPattern.test(domain)) {
    fieldErrors.domain = "Enter a domain like example.com.";
  }

  return fieldErrors;
}

export function websiteFormMessage(fieldErrors: WebsiteFieldErrors) {
  if (fieldErrors.name && fieldErrors.domain) {
    return "Enter a name and a valid domain.";
  }

  return (
    fieldErrors.name ?? fieldErrors.domain ?? "Check the form and try again."
  );
}
