# Dépannage

## Le serveur ne se connecte pas {#connect}

Exécutez `/craftmcp status`. S’il est déconnecté, la dernière erreur s’affiche aussi.

- **Pas de jeton** : exécutez `/craftmcp pair` et terminez dans le navigateur.
- **Jeton refusé** : le serveur a été retiré sur le tableau de bord, ou le jeton a changé. Reconnectez-le.
- **Relais injoignable** : le serveur doit pouvoir se connecter vers l’extérieur à `craftmcp.aki.sh` sur le port 443. Vérifiez le pare-feu de l’hôte. La plupart des hébergeurs l’autorisent par défaut.

Après avoir modifié `config.yml`, exécutez `/craftmcp reload`.

## La connexion par code échoue {#pair}

- Le code est valable 10 minutes. Exécutez de nouveau `/craftmcp pair` pour en obtenir un autre.
- Une seule connexion à la fois peut être en cours sur un serveur. Attendez que la première se termine ou expire.
- `relay.url` doit être renseigné dans la configuration. Par défaut, c’est le relais hébergé.

## L’IA ne voit pas mon serveur {#not-seen}

- Vérifiez sur le [tableau de bord](/docs/dashboard) que le serveur est en ligne.
- L’application IA est peut-être limitée à certains [projets](/docs/dashboard#projects). Vérifiez dans **Applications IA**.
- Certains clients ne chargent la liste des outils qu’au démarrage. Redémarrez le client ou commencez une nouvelle conversation.

## L’IA dit qu’elle n’y est pas autorisée {#not-allowed}

Le mode du serveur ne le permet pas. Choisissez un autre mode sur la page du serveur dans le tableau de bord. Un mode au-dessus de `max-mode` peut être choisi une fois `max-mode` augmenté dans `plugins/CraftMCP/config.yml` et `/craftmcp reload` lancé. Voir [Niveaux et approbations](/docs/levels#modes).

Si l’IA dit qu’un fichier est hors des chemins autorisés, ajoutez-le à `files.allowed` (voir [Configuration](/docs/config#files)). Les jars, les mondes et le dossier de CraftMCP ne peuvent jamais être ouverts.

## Les approbations n’apparaissent pas {#approvals}

- Seuls les joueurs ayant `craftmcp.approve` les voient. Les opérateurs l’ont par défaut ; sur Velocity, donnez-la avec un plugin de permissions.
- Si personne ayant la permission n’est en ligne, répondez dans la console ou sur le tableau de bord, ou configurez les [notifications](/docs/notifications).
- Une approbation expire après `approval.timeout-seconds` (90 s), et l’action n’est pas exécutée.

## Une modification a cassé quelque chose {#undo}

Chaque modification de fichier est précédée d’une sauvegarde. Demandez à l’IA « annule la dernière modification de server.properties », ou regardez dans `plugins/CraftMCP/backups/`. Un plugin remplacé par `install_plugin` se trouve dans `plugins/CraftMCP/old-jars/`.

## Toujours bloqué {#help}

[Signalez le problème sur GitHub](https://github.com/AxAce67/CraftMCP/issues) avec la sortie de `/craftmcp status` et les lignes pertinentes du journal du serveur. N’incluez pas votre `relay.token`.
