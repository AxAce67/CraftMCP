# Commandes et permissions

## Commandes {#commands}

`/craftmcp` (ou `/cmcp`) fonctionne dans la console et en jeu.

| Commande | Ce qu’elle fait | Permission |
|---|---|---|
| `/craftmcp status` | Si le serveur est connecté, son nom, le relais et les niveaux autorisés | `craftmcp.admin` |
| `/craftmcp pair` | Affiche un code et un lien pour relier le serveur à votre compte | `craftmcp.admin` |
| `/craftmcp approve <numéro>` | Approuve une action en attente | `craftmcp.approve` |
| `/craftmcp deny <numéro>` | Refuse une action en attente | `craftmcp.approve` |
| `/craftmcp backup [monde]` | Sauvegarde les mondes maintenant (ou un seul) | `craftmcp.admin` |
| `/craftmcp reload` | Relit `config.yml` et se reconnecte | `craftmcp.admin` |

`/craftmcp` seul équivaut à `/craftmcp status`.

## Permissions {#permissions}

| Permission | | Par défaut |
|---|---|---|
| `craftmcp.admin` | État, connexion et rechargement. Inclut `craftmcp.approve` | opérateurs |
| `craftmcp.approve` | Est sollicité pour les actions dangereuses et peut y répondre | opérateurs |

Sur Velocity, il n’y a pas d’opérateurs : donnez ces permissions avec un plugin comme LuckPerms. La console peut toujours utiliser toutes les commandes.

## Fichiers {#files}

| Chemin | |
|---|---|
| `plugins/CraftMCP/config.yml` | La [configuration](/docs/config) |
| `plugins/CraftMCP/audit.log` | Chaque appel de l’IA : heure, application, outil, arguments, résultat |
| `plugins/CraftMCP/backups/` | Les fichiers de configuration tels qu’ils étaient avant chaque modification |
| `plugins/CraftMCP/old-jars/` | Les jars de plugins remplacés par `install_plugin` |
| `backups/worlds/` | Les sauvegardes de mondes faites par `backup_world` |
