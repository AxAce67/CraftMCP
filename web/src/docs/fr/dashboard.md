# Tableau de bord

Le [tableau de bord]({{origin}}/dashboard) montre vos serveurs, ce que l’IA a fait et les applications IA connectées.

## Serveurs {#servers}

Chaque serveur connecté, s’il est en ligne, sa version et les outils qu’il propose. Ouvrez un serveur pour le renommer ou le retirer. Le retirer le déconnecte ; pour le reconnecter, exécutez `/craftmcp pair`.

## En direct {#live}

La vue d’ensemble et la page de chaque serveur montrent ce que l’IA fait en ce moment : chaque appel d’outil pendant qu’il s’exécute, avec sa durée, et les derniers terminés. Seuls le nom de l’outil, le serveur et l’application sont affichés.

## Sauvegardes des mondes {#worlds}

Sur la page d’un serveur, vous pouvez sauvegarder ses mondes maintenant et remettre un monde dans l’état d’une sauvegarde. La restauration demande une approbation (vous pouvez répondre sur place ou en jeu) et a lieu au prochain démarrage du serveur ; rien ne change d’ici là. Voir [Outils](/docs/tools#worlds).

## Projets {#projects}

Les projets regroupent des serveurs, par exemple production et test. Chaque application IA peut être limitée à certains projets : un assistant de test ne peut alors pas toucher à la production.

- Créez et renommez des projets dans **Gérer les projets**.
- Déplacez un serveur vers un autre projet depuis sa page.
- Choisissez les projets d’une application quand vous l’autorisez, ou plus tard dans **Applications IA**.

## Approbations {#approvals}

Les actions dangereuses en attente de réponse. Approuvez-les ou refusez-les ici, comme en jeu. Voir [Niveaux et approbations](/docs/levels#approve).

## Activité {#activity}

Ce que vos applications IA ont fait ces 90 derniers jours : heure, serveur, outil, application, résultat et durée. CraftMCP ne conserve ni les arguments ni les résultats ; le relevé complet de chaque appel se trouve dans `plugins/CraftMCP/audit.log` sur le serveur.

## Applications IA {#apps}

Les clients IA avec lesquels vous vous êtes connecté. Vous pouvez changer les projets que chaque application peut utiliser, ou la déconnecter. Une application déconnectée doit se reconnecter.

## Paramètres {#settings}

- **Général** : votre nom, votre adresse e-mail et la langue.
- **Notifications** : Discord et e-mail, voir [Notifications](/docs/notifications).
- **Sécurité** : méthodes de connexion (clés d’accès, Discord, GitHub, Google) et appareils connectés.
- **Compte** : suppression du compte.
