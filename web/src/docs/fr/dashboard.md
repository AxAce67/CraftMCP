# Tableau de bord

Le [tableau de bord]({{origin}}/dashboard) montre vos serveurs, ce que l’IA a fait et les applications IA connectées.

## Serveurs {#servers}

Les serveurs que vous avez connectés, avec leur état en ligne, leur mode d’IA et la version du plugin. Ouvrez un serveur pour voir ses onglets : **Aperçu** (son état et son [mode d’IA](/docs/levels#modes)), **Mondes**, **Activité**, **Outils** (si chacun s’exécute, demande une approbation ou est désactivé) et **Réglages** (renommer, déplacer vers un autre projet, retirer). Retirer un serveur le déconnecte ; lancez `/craftmcp pair` pour le reconnecter.

## En direct {#live}

**Activité**, et l’onglet **Activité** de chaque serveur, montrent en haut ce que fait l’IA en ce moment : les outils en cours avec le temps écoulé, et les derniers terminés. L’historique en dessous s’allonge sans recharger. Quand l’IA travaille, la page du serveur l’indique aussi à côté de son nom.

## Sauvegardes des mondes {#worlds}

Sur la page d’un serveur, vous pouvez sauvegarder ses mondes maintenant et remettre un monde dans l’état d’une sauvegarde. La restauration demande une approbation (vous pouvez répondre sur place ou en jeu) et a lieu au prochain démarrage du serveur ; rien ne change d’ici là. Voir [Outils](/docs/tools#worlds).

## Projets {#projects}

Les projets regroupent des serveurs, par exemple production et test. Chaque application IA peut être limitée à certains projets : un assistant de test ne peut alors pas toucher à la production.

- Créez et renommez des projets dans **Gérer les projets**.
- Déplacez un serveur vers un autre projet depuis sa page.
- Choisissez les projets d’une application quand vous l’autorisez, ou plus tard dans **Applications IA**.

## Approbations {#approvals}

Les actions qui attendent une réponse. Approuvez-les ou refusez-les ici, comme en jeu. Voir [Niveaux et approbations](/docs/levels#approve).

## Activité {#activity}

Ce que vos applications IA ont fait ces 90 derniers jours : heure, serveur, outil, application, résultat et durée. CraftMCP ne conserve ni les arguments ni les résultats ; le relevé complet de chaque appel se trouve dans `plugins/CraftMCP/audit.log` sur le serveur.

## Applications IA {#apps}

L’URL du serveur MCP à ajouter à un client d’IA, et les clients d’IA connectés. Changez les projets que chaque application peut utiliser, ou déconnectez-la. Une application déconnectée doit se reconnecter.

## Paramètres {#settings}

- **Général** : votre nom, votre adresse e-mail et la langue.
- **Notifications** : Discord et e-mail, voir [Notifications](/docs/notifications).
- **Sécurité** : méthodes de connexion (clés d’accès, Discord, GitHub, Google) et appareils connectés.
- **Compte** : suppression du compte.
