import type { LegalText } from './types';

const fr: LegalText = {
  updated: 'Dernière mise à jour : {date}',
  notice: 'Cette version française est une traduction fournie pour votre commodité. En cas de divergence avec la version japonaise, la version japonaise prévaut.',
  readOriginal: 'Lire la version japonaise',
  contact: ['Vous pouvez contacter l’opérateur via ', '. N’indiquez pas d’informations personnelles dans un ticket public ; dites simplement que vous souhaitez être contacté.'],
  terms: {
    title: 'Conditions d’utilisation',
    lead: 'Les présentes conditions régissent votre utilisation de CraftMCP (le « service »), fourni sur craftmcp.aki.sh par AxAce67 (l’« opérateur »). En utilisant le service, vous acceptez ces conditions.',
    sections: [
      { title: 'Votre compte', body: [
        'Vous vous connectez avec un code envoyé à votre adresse e-mail, une clé d’accès, ou votre compte Discord, GitHub ou Google.',
        'Vous êtes responsable de votre compte. L’opérateur n’est pas responsable de ce qui se passe lorsqu’une autre personne l’utilise.',
      ] },
      { title: 'Prix et préversion', body: [
        'Le service est actuellement proposé gratuitement, en préversion.',
        'Les fonctionnalités et les conditions du service peuvent changer sans préavis. Si le service devient payant, cela sera annoncé à l’avance sur le site, et rien ne vous sera jamais facturé sans votre accord.',
      ] },
      { title: 'Vos responsabilités', body: [
        'Ne connectez que des serveurs Minecraft que vous êtes autorisé à gérer.',
        'Vous décidez de ce que l’IA peut faire (les niveaux d’autorisation) dans le fichier de configuration du serveur, et vous êtes responsable des actions que vous autorisez.',
        'Le service sauvegarde les fichiers de configuration avant de les modifier, mais vous devez conserver vos propres sauvegardes de l’ensemble du serveur, mondes compris.',
      ] },
      { title: 'Ce qui est interdit', body: [[
        'Utiliser le service de manière illégale',
        'Connecter des serveurs que vous n’êtes pas autorisé à gérer',
        'Attaquer le service, y accéder sans autorisation ou lui imposer une charge excessive',
        'Vous faire passer pour quelqu’un d’autre',
        'Tout autre comportement que l’opérateur juge nuisible au service',
      ]] },
      { title: 'Clients IA et autres services', body: [
        'Les clients IA tels que Claude et ChatGPT sont des services tiers, soumis à leurs propres conditions et politiques de confidentialité.',
        'La connexion avec Discord, GitHub ou Google, ainsi que les notifications envoyées sur Discord, sont également soumises aux conditions de ces services.',
        'L’opérateur ne garantit pas que ce qu’une IA dit ou fait soit correct.',
      ] },
      { title: 'Approbations et notifications', body: [
        'Les commandes dangereuses peuvent être approuvées en jeu, dans la console ou dans le tableau de bord. Vous êtes responsable des conséquences de ce que vous approuvez.',
        'Il n’est pas garanti que les notifications (Discord, e-mail) arrivent, ni qu’elles arrivent à temps. Une commande en attente ne s’exécute pas sans réponse, mais ne vous fiez pas aux seules notifications pour les décisions importantes.',
      ] },
      { title: 'Suspension et suppression', body: [
        'Si vous enfreignez ces conditions, l’opérateur peut suspendre votre utilisation et supprimer votre compte sans préavis.',
        'Vous pouvez supprimer votre compte à tout moment dans les Paramètres du tableau de bord.',
      ] },
      { title: 'Modifications, interruptions et arrêt', body: [
        'Le service peut être interrompu, modifié ou arrêté pour maintenance, panne ou toute autre raison. Un arrêt sera annoncé à l’avance sur le site dans la mesure du possible.',
      ] },
      { title: 'Limitation de responsabilité', body: [
        'Le service est fourni en l’état, sans aucune garantie d’adéquation à un usage, de disponibilité ou d’absence de défauts.',
        'Sauf faute intentionnelle ou lourde, l’opérateur n’est pas responsable des dommages causés par l’utilisation du service, y compris la perte de données, l’indisponibilité du serveur ou les actions effectuées par une IA.',
      ] },
      { title: 'Open source', body: [
        'CraftMCP est open source sous licence MIT. Ces conditions s’appliquent au service que l’opérateur exploite sur craftmcp.aki.sh, et non aux copies de CraftMCP que vous exécutez vous-même.',
      ] },
      { title: 'Modification de ces conditions', body: [
        'L’opérateur peut modifier ces conditions. Les modifications prennent effet dès leur publication sur cette page, et continuer à utiliser le service ensuite vaut acceptation. Les modifications importantes seront annoncées sur le site.',
      ] },
      { title: 'Droit applicable', body: [
        'Ces conditions sont régies par le droit japonais. Le tribunal de district compétent pour le lieu de résidence de l’opérateur a compétence exclusive en première instance.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    lead: 'Cette page explique quelles informations l’opérateur, AxAce67, conserve lorsque vous utilisez CraftMCP (craftmcp.aki.sh, le « service »), pourquoi, et pendant combien de temps.',
    sections: [
      { title: 'Ce que nous conservons', body: [[
        'Compte : votre adresse e-mail, votre nom affiché et la date de votre inscription',
        'Autres comptes : si vous vous connectez avec Discord, GitHub ou Google, ou les associez, votre identifiant, votre nom affiché, votre avatar et votre adresse e-mail sur ce service',
        'Clés d’accès : la clé publique, son nom et sa date d’ajout (les empreintes, le visage et les autres données biométriques ne quittent jamais votre appareil et ne nous sont jamais envoyés)',
        'Acceptation des conditions : la version acceptée, la date et l’adresse IP',
        'Sessions : un cookie de session, ainsi que l’adresse IP et le navigateur (user agent) depuis lesquels vous vous êtes connecté',
        'Utilisation du site et erreurs : pages vues, site d’origine, type d’appareil et de navigateur et pays (Umami, sans cookies), ainsi que le détail et l’emplacement des erreurs du site et des serveurs (GlitchTip). Les deux fonctionnent sur nos propres serveurs et rien n’est envoyé à des services externes',
        'Serveurs connectés : nom, logiciel serveur et version, date de la dernière connexion, liste des outils proposés et jeton de connexion (stocké sous forme de hachage)',
        'Applications IA : le nom de chaque client IA que vous avez autorisé, l’autorisation et ses jetons d’accès',
        'Activité : quand, sur quel serveur, quel outil a été appelé par quelle IA, si l’appel a réussi et combien de temps il a pris',
        'Paramètres des notifications : l’URL de votre webhook Discord, ce dont vous voulez être averti et la langue',
      ]] },
      { title: 'Ce que nous ne conservons pas', body: [
        'Ce qui transite entre l’IA et votre serveur (lignes de journal, contenu des fichiers de configuration, sortie des commandes, etc.) passe par le service, mais n’est jamais stocké ni journalisé.',
        'Il n’y a pas de mot de passe. Vous vous connectez avec un code à usage unique envoyé par e-mail, une clé d’accès ou un autre compte.',
        'Ce qu’une IA vous demande d’approuver (une commande, par exemple) n’est gardé en mémoire que pendant l’attente et n’est jamais stocké. Si les notifications sont activées, il y figure.',
      ] },
      { title: 'Pourquoi', body: [[
        'Pour fournir le service et vérifier que c’est bien vous qui vous connectez',
        'Pour afficher vos serveurs et votre activité dans le tableau de bord',
        'Pour prévenir les abus et traiter les pannes',
        'Pour envoyer les notifications que vous avez activées (approbations en attente, serveurs hors ligne)',
        'Pour vous informer de changements importants, comme de nouvelles conditions ou l’arrêt du service',
      ]] },
      { title: 'Combien de temps', body: [
        'L’activité est supprimée automatiquement au bout de 90 jours.',
        'Lorsque vous supprimez votre compte, ses serveurs, applications IA et activité sont supprimés. Des copies peuvent subsister dans les journaux d’exploitation et les sauvegardes pendant une durée limitée.',
      ] },
      { title: 'Partage', body: [
        'Nous ne communiquons vos informations à personne sans votre consentement, sauf obligation légale.',
        'Le service fonctionne sur des serveurs loués à un hébergeur. Si vous vous connectez avec Discord, GitHub ou Google, nous recevons de ce service les informations indiquées ci-dessus. Si vous activez les notifications Discord, le nom du serveur, le nom de l’application IA et ce qu’elle demande sont envoyés à Discord via le webhook que vous avez indiqué. Les e-mails de connexion et de notification sont envoyés depuis un serveur de messagerie géré par l’opérateur.',
        'Ce qui parvient à votre client IA dépend de ce que vous autorisez sur votre serveur. Les informations qui parviennent à un client IA sont traitées selon la politique de confidentialité de ce fournisseur.',
      ] },
      { title: 'Cookies', body: [
        'Nous utilisons uniquement un cookie qui vous garde connecté, et le stockage de votre navigateur pour mémoriser votre langue. Il n’y a pas de publicité. Les visites sont comptées avec Umami, qui fonctionne sur notre propre serveur et n’utilise pas de cookies.',
      ] },
      { title: 'Sécurité', body: [
        'Tout le trafic est chiffré en HTTPS. Les jetons de connexion sont stockés sous forme de hachage, et l’accès administratif à la base de données n’est autorisé que par des chemins restreints. Le plugin masque les valeurs secrètes, comme les mots de passe et les jetons, avant que quoi que ce soit n’atteigne l’IA. Pour les clés d’accès, seule la clé publique est conservée.',
      ] },
      { title: 'Vos demandes', body: [
        'Vous pouvez consulter et supprimer la plupart de ces informations dans le tableau de bord. Pour toute autre demande, comme une demande d’accès, de rectification ou de suppression, contactez-nous comme indiqué ci-dessous.',
      ] },
      { title: 'Modification de cette politique', body: [
        'Les modifications seront publiées sur cette page, et les modifications importantes annoncées sur le site.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
};

export default fr;
