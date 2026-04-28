const SAFE_EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

export function sanitizeExternalUrl(rawUrl: string) {
  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl) {
    return "";
  }

  try {
    const parsedUrl = new URL(trimmedUrl);
    return SAFE_EXTERNAL_PROTOCOLS.has(parsedUrl.protocol.toLowerCase()) ? trimmedUrl : "";
  } catch {
    return "";
  }
}

export function isSafeExternalUrl(rawUrl: string) {
  return Boolean(sanitizeExternalUrl(rawUrl));
}
