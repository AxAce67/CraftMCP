# Outils

Les outils que l’IA peut utiliser, et le niveau requis pour chacun. L’IA les choisit elle-même ; vous n’avez jamais à les nommer. Voir [Niveaux et approbations](/docs/levels).

## État et lag {#status}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `server_status` | Version, TPS et durée des ticks, mémoire, mondes, plugins | read |
| `performance` | Durée des 100 derniers ticks, ramasse-miettes, CPU, threads | read |
| `profile_server` | Échantillonne le thread du serveur un moment et montre où part le temps : par plugin, par type de travail, et les méthodes les plus coûteuses | read |
| `world_stats` | Entités et entités de bloc par type dans chaque monde, les chunks les plus chargés, les réglages liés au lag | read |
| `world_settings` | Règles du jeu, difficulté, heure, météo, point d’apparition et bordure de chaque monde | read |

## Journaux {#logs}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `read_logs` | Lignes récentes du journal ; erreurs et avertissements avec leur trace ; recherche de texte | read |
| `search_logs` | Recherche dans les journaux des derniers jours, y compris les archives `.log.gz` | read |

## Fichiers et sauvegardes {#files}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `list_files`, `read_file` | Fichiers de configuration des dossiers autorisés ; les secrets sont masqués | read |
| `write_file` | Écrit un fichier de configuration. L’ancien est sauvegardé d’abord ; un YAML ou JSON invalide est refusé | modify |
| `list_backups`, `restore_backup` | Les sauvegardes faites avant chaque modification, et l’annulation d’une modification | read / modify |

Les fichiers autorisés se règlent dans [Configuration](/docs/config#files).

## Mondes {#worlds}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `backup_world`, `list_world_backups` | Compresse un monde en zip pendant que le serveur tourne. Les 5 plus récentes par monde sont conservées, et la sauvegarde peut aussi se faire chaque jour ([Configuration](/docs/config#worlds)) | modify / read |
| `restore_world` | Remet un monde dans l’état d’une sauvegarde, ou seulement une zone | dangerous |
| `cancel_world_restore` | Annule une restauration qui n’a pas encore eu lieu | modify |
| `world_rule` | Change l’heure ou la météo ; ou la difficulté, une règle du jeu ou la bordure du monde | command / dangerous |

Un monde utilisé ne peut pas être remplacé : `restore_world` planifie donc la restauration, qui a lieu au prochain démarrage du serveur, avant le chargement des mondes. L’IA planifie ensuite en général un redémarrage avec une annonce. Avec une zone, des fichiers de région entiers (512 × 512 blocs) sont remis et le reste du monde ne change pas. Le monde tel qu’il était est conservé dans `backups/worlds/replaced`, ce qui permet d’annuler une restauration à la main.

## Joueurs {#players}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `list_players` | Joueurs en ligne | read |
| `player_info` | Un joueur, en ligne ou non : dernière connexion, temps de jeu, opérateur, liste blanche, bannissement, position, santé | read |
| `access_lists` | La liste blanche, les opérateurs et les bannissements | read |
| `player_inventory` | Ce que porte un joueur en ligne et le contenu de son coffre de l’Ender | read |
| `message_players` | Envoie un message dans le chat à tous ou à un joueur | command |
| `give_item` | Donne un objet à un joueur connecté | command |
| `teleport_player` | Déplace un joueur connecté vers un autre joueur ou des coordonnées | command |
| `moderate_player` | Avertit, expulse, bannit (pour un temps ou définitivement) ou débannit un joueur | command (avertissement) / dangerous |

## Plugins {#plugins}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `list_plugins` | Plugins installés ; pour l’un d’eux, ses détails, commandes et permissions | read |
| `plugin_updates` | Versions plus récentes des plugins installés sur [CraftShelf](https://shelf.aki.sh) et Modrinth. Seules les empreintes des jars sont envoyées, à Modrinth | read |
| `install_plugin` | Installe ou met à jour un plugin depuis CraftShelf ou Modrinth. Le téléchargement est vérifié par son empreinte, l’ancien jar est déplacé dans `plugins/CraftMCP/old-jars`, et le changement prend effet au prochain redémarrage | dangerous |
| `update_craftmcp` | Met à jour CraftMCP lui-même depuis ses versions GitHub, sur Paper, Velocity, Fabric et NeoForge. Le jar est vérifié avec les SHA-256 de la version, l’ancien jar est déplacé dans `old-jars`, et la mise à jour s’applique au prochain redémarrage. Avec `check`, indique seulement s’il existe une version plus récente | dangerous (read avec `check`) |

## Commandes {#commands}

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `run_command` | Une commande console, avec sa sortie | command / dangerous |
| `schedule_command` | Exécute une commande plus tard ou toutes les quelques minutes, en prévenant les joueurs (par exemple un redémarrage dans 10 minutes) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | Les commandes planifiées, et l’annulation de l’une d’elles | read / command |

Une commande est dangereuse lorsqu’elle figure dans la [liste des commandes dangereuses](/docs/config#commands). Les commandes planifiées sont enregistrées et reviennent après un redémarrage ; une commande unique dont l’heure est passée pendant que le serveur était arrêté est abandonnée. On peut en planifier 20 au plus, et les répétitions sont espacées d’au moins 5 minutes.

## Avec d’autres plugins {#integrations}

Ces outils n’apparaissent que si le plugin est installé.

| Outil | Nécessite | Ce qu’il fait | Niveau |
|---|---|---|---|
| `block_history` | CoreProtect | Qui a cassé, posé ou utilisé quels blocs, où et quand | read |
| `permissions` | LuckPerms | Groupes et parcours, permissions et membres d’un groupe, groupes d’un joueur, et si un joueur a une permission | read |

Sans CoreProtect, `block_history` lit le [journal des blocs](/docs/config#block-log) de CraftMCP ; il fonctionne donc sur tous les serveurs, Fabric et NeoForge compris.

L’IA peut aussi utiliser n’importe quel plugin via ses commandes (`run_command`) et ses fichiers de configuration (`read_file`, `write_file`).

## Sur Fabric et NeoForge {#mods}

Les mêmes outils que sur Paper, avec des mods à la place des plugins : `list_mods`, `mod_updates` et `install_mod` (depuis CraftShelf ou Modrinth). Voir [Serveurs Fabric et NeoForge](/docs/fabric).

## Sur Velocity {#velocity}

Le proxy dispose des mêmes outils de journaux, de fichiers et de sauvegardes, plus :

| Outil | Ce qu’il fait | Niveau |
|---|---|---|
| `proxy_status` | Version, mémoire et joueurs du proxy ; pour chaque serveur derrière lui s’il répond, sa version, ses joueurs et sa latence | read |
| `list_players` | Les joueurs du proxy avec leur serveur, leur ping et leur version | read |
| `player_info` | Un joueur : serveur, connexion, et s’il a une permission | read |
| `list_plugins` | Les plugins du proxy et leurs dépendances | read |
| `plugin_updates`, `install_plugin` | Mises à jour des plugins du proxy sur CraftShelf et Modrinth, et leur installation | read / dangerous |
| `permissions` | Avec LuckPerms sur le proxy | read |
| `run_command`, `schedule_command` | Commandes du proxy comme `glist` et `send` | command / dangerous |
| `message_players` | Messages dans le chat à tous, aux joueurs d’un serveur, ou à un joueur | command |
| `send_players` | Déplace un joueur, ou tous ceux d’un serveur, vers un autre serveur | command / dangerous |
| `kick_player` | Déconnecte un joueur du proxy | dangerous |
| `performance` | Mémoire, ramasse-miettes, charge CPU, threads et durée de fonctionnement du proxy | read |
| `profile_server` | Échantillonne les threads réseau et événements du proxy et montre le temps pris par chaque plugin | read |
