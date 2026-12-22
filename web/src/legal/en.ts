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
        'You sign in with a code sent to your email address, a passkey, or your Discord, GitHub or Google account.',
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
      { title: 'AI clients and other services', body: [
        'AI clients such as Claude and ChatGPT are third-party services, covered by their own terms and privacy policies.',
        'Signing in with Discord, GitHub or Google, and notifications sent to Discord, are also covered by the terms of those services.',
        'The operator does not guarantee that what an AI says or does is correct.',
      ] },
      { title: 'Approvals and notifications', body: [
        'Dangerous commands can be approved in game, in the console or on the dashboard. You are responsible for the results of what you approve.',
        'Notifications (Discord, email) are not guaranteed to arrive, or to arrive on time. A waiting command does not run without an answer, but do not rely on notifications alone for important decisions.',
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
        'Account: your email address, display name and when you signed up',
        'Other accounts: if you sign in with or connect Discord, GitHub or Google, your user ID, display name, avatar and email address there',
        'Passkeys: the public key, its name and when it was added (fingerprints, faces and other biometrics never leave your device and are never sent to us)',
        'Agreement to the terms: which version you agreed to, when, and from which IP address',
        'Sessions: a session cookie, and the IP address and browser (user agent) you signed in from',
        'Site usage and errors: pages viewed, referrer, device and browser type and country (Umami, no cookies), and the details and place of errors in the website and servers (GlitchTip). Both run on our own servers and nothing is sent to outside services',
        'Connected servers: name, server software and version, when it was last connected, the list of tools it offers, and its connection token (stored hashed)',
        'AI apps: the name of each AI client you allowed, the grant, and its access tokens',
        'Activity: when, on which server, which tool was called by which AI, whether it worked and how long it took',
        'Notification settings: your Discord webhook URL, what to be told about, and the language',
      ]] },
      { title: 'What we do not keep', body: [
        'What passes between the AI and your server (log lines, config file contents, command output and so on) goes through the service but is never stored or logged.',
        'There are no passwords. You sign in with a one-time code sent by email, a passkey or another account.',
        'What an AI asks you to approve (a command, for example) is only kept in memory while it waits, and is never stored. If notifications are on, it is included in them.',
      ] },
      { title: 'Why', body: [[
        'To provide the service and check that you are who signs in',
        'To show your servers and activity in the dashboard',
        'To prevent abuse and deal with failures',
        'To send the notifications you turned on (waiting approvals, servers going offline)',
        'To tell you about important changes, such as new terms or the service shutting down',
      ]] },
      { title: 'How long', body: [
        'Activity is deleted automatically after 90 days.',
        'When you delete your account, its servers, AI apps and activity are deleted. Copies may remain in operational logs and backups for a limited time.',
      ] },
      { title: 'Sharing', body: [
        'We do not give your information to anyone else without your consent, unless the law requires it.',
        'The service runs on servers rented from a hosting provider. If you sign in with Discord, GitHub or Google, we receive the information above from that service. If you turn on Discord notifications, the server name, the AI app’s name and what it asks to do are sent to Discord through the webhook you gave. Sign-in and notification emails are sent from a mail server the operator runs.',
        'What reaches your AI client depends on what you allow on your server. Information that reaches an AI client is handled under that provider’s privacy policy.',
      ] },
      { title: 'Cookies', body: [
        'We only use a cookie that keeps you signed in, and your browser’s storage to remember your language. There are no ads. Page views are counted with Umami, which runs on our own server and uses no cookies.',
      ] },
      { title: 'Security', body: [
        'All traffic is encrypted with HTTPS. Connection tokens are stored hashed, and administrative access to the database is only allowed over restricted paths. The plugin hides secret values, such as passwords and tokens, before anything reaches the AI. For passkeys, only the public key is stored.',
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
