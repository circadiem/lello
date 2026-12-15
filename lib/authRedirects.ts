function origin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

/** Where password-reset emails should land. */
export function resetPasswordRedirect(): string {
  return `${origin()}/reset-password`;
}

/** Where magic-link and signup confirmation emails should land. */
export function emailLinkRedirect(): string {
  return `${origin()}/`;
}
