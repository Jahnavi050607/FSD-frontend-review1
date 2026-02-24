/**
 * Validates that a URL is a safe HTTP/HTTPS URL
 * Prevents XSS attacks via javascript:, data:, file: protocols
 */
export const validateUrl = (url: string): boolean => {
  if (!url || url.trim() === '') {
    return true; // Empty URLs are allowed (optional field)
  }
  
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

/**
 * Safely renders a URL for display
 * Returns null if the URL is not safe
 */
export const getSafeUrl = (url: string | null): string | null => {
  if (!url) return null;
  
  try {
    const parsed = new URL(url);
    if (['http:', 'https:'].includes(parsed.protocol)) {
      return url;
    }
    return null;
  } catch {
    return null;
  }
};
