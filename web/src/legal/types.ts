/** A section: a heading, then paragraphs; a paragraph that is an array is a bulleted list. 'GITHUB_ISSUES' is the contact paragraph. */
export type Section = { title: string; body: (string | string[])[] };
export type Doc = { title: string; lead: string; sections: Section[] };

/** The terms and the privacy policy in one language. The Japanese text is the original. */
export interface LegalText {
  /** "Last updated: {date}" */
  updated: string;
  /** The contact paragraph, before and after the "GitHub Issues" link. */
  contact: [string, string];
  /** Translations only: that the Japanese version prevails, and a link label to it. */
  notice?: string;
  readOriginal?: string;
  terms: Doc;
  privacy: Doc;
}
