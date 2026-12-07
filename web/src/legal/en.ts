import type { LegalText } from './types';

const en: LegalText = {
  updated: 'Last updated: {date}',
  notice: 'This English version is a translation provided for convenience. If it differs from the Japanese version, the Japanese version prevails.',
  readOriginal: 'Read the Japanese version',
  contact: ['Contact the operator through ', '. Do not put personal information in a public issue; just say that you would like to be contacted.'],
  terms: {
    title: 'Terms of Service',
    lead: 'These terms govern your use of CraftMCP (the "service"), provided at craftmcp.aki.sh by AxAce67 (the "operator"). By using the service you agree to these terms.',
    sections: [
      { title: 'Your account', body: [
        'You sign in with a code sent to your email address, or with Discord.',
        'You are responsible for your account. The operator is not responsible for what happens when someone else uses it.',
      ] },
      { title: 'Price and preview', body: [
        'The service is currently offered free of charge as a preview.',
        'Features and terms of the service may change without notice. If the service ever becomes paid, this will be announced on the site in advance, and you will never be charged without agreeing to it.',
      ] },
      { title: 'Your responsibilities', body: [
        'Only connect Minecraft servers that you are allowed to manage.',
        'You decide what the AI may do (the permission levels) in the server’s config file, and you are responsible for the actions you allow.',
        'The service backs up config files before changing them, but you should keep your own backups of the whole server, including worlds.',
      ] },
      { title: 'What you must not do', body: [[
        'Use the service against the law',
        'Connect servers you are not allowed to manage',
        'Attack the service, access it without permission or put excessive load on it',
        'Pretend to be someone else',
        'Anything else that the operator finds disrupts the service',
      ]] },
      { title: 'AI clients', body: [
        'AI clients such as Claude and ChatGPT are third-party services, covered by their own terms and privacy policies.',
        'The operator does not guarantee that what an AI says or does is correct.',
      ] },
      { title: 'Suspension and deletion', body: [
        'If you break these terms, the operator may suspend your use and delete your account without notice.',
        'You can delete your account at any time under Settings in the dashboard.',
      ] },
      { title: 'Changes, interruptions and shutdown', body: [
        'The service may be interrupted, changed or shut down for maintenance, failures or other reasons. A shutdown will be announced on the site in advance where possible.',
      ] },
      { title: 'Disclaimer', body: [
        'The service is provided as is, without any warranty of fitness for a purpose, availability or freedom from defects.',
        'Except in cases of intent or gross negligence, the operator is not liable for damage caused by using the service, including lost data, server downtime or actions taken by an AI.',
      ] },
      { title: 'Open source', body: [
        'CraftMCP is open source under the MIT License. These terms apply to the service the operator runs at craftmcp.aki.sh, not to copies of CraftMCP that you run yourself.',
      ] },
      { title: 'Changes to these terms', body: [
        'The operator may change these terms. Changes take effect when posted on this page, and using the service afterwards means you accept them. Important changes will be announced on the site.',
      ] },
      { title: 'Governing law', body: [
        'These terms are governed by the laws of Japan. The district court with jurisdiction over the operator’s place of residence has exclusive jurisdiction in the first instance.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    lead: 'This page explains what information the operator, AxAce67, keeps when you use CraftMCP (craftmcp.aki.sh, the "service"), why, and for how long.',
    sections: [
      { title: 'What we keep', body: [[
        'Account: your email address and when you signed up. If you sign in with Discord: your Discord user ID, display name, avatar and email address',
        'Sessions: a session cookie, and the IP address and browser (user agent) you signed in from',
        'Connected servers: name, server software and version, when it was last connected, the list of tools it offers, and its connection token (stored hashed)',
        'AI apps: the name of each AI client you allowed, the grant, and its access tokens',
        'Activity: when, on which server, which tool was called by which AI, whether it worked and how long it took',
      ]] },
      { title: 'What we do not keep', body: [
        'What passes between the AI and your server (log lines, config file contents, command output and so on) goes through the service but is never stored or logged.',
        'There are no passwords. You sign in with a one-time code sent by email, or with Discord.',
      ] },
      { title: 'Why', body: [[
        'To provide the service and check that you are who signs in',
        'To show your servers and activity in the dashboard',
        'To prevent abuse and deal with failures',
        'To tell you about important changes, such as new terms or the service shutting down',
      ]] },
      { title: 'How long', body: [
        'Activity is deleted automatically after 90 days.',
        'When you delete your account, its servers, AI apps and activity are deleted. Copies may remain in operational logs and backups for a limited time.',
      ] },
      { title: 'Sharing', body: [
        'We do not give your information to anyone else without your consent, unless the law requires it.',
        'The service runs on servers rented from a hosting provider. If you sign in with Discord, we receive the information above from Discord. Sign-in emails are sent from a mail server the operator runs.',
        'What reaches your AI client depends on what you allow on your server. Information that reaches an AI client is handled under that provider’s privacy policy.',
      ] },
      { title: 'Cookies', body: [
        'We only use a cookie that keeps you signed in, and your browser’s storage to remember your language. There are no ads and no analytics tools.',
      ] },
      { title: 'Security', body: [
        'All traffic is encrypted with HTTPS. Connection tokens are stored hashed, and administrative access to the database is only allowed over restricted paths. The plugin hides secret values, such as passwords and tokens, before anything reaches the AI.',
      ] },
      { title: 'Your requests', body: [
        'You can see and delete most of this information in the dashboard. For anything else, such as access, correction or deletion requests, contact us as below.',
      ] },
      { title: 'Changes to this policy', body: [
        'Changes will be posted on this page, and important changes announced on the site.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
};

export default en;
