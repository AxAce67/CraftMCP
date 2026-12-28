/** The site's address. While the pages are built it is not known yet; the relay puts it in when it serves them. */
export const SITE_ORIGIN = typeof location === 'undefined' ? 'https://origin.invalid' : location.origin;
