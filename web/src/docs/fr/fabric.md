# Serveurs Fabric

CraftMCP existe aussi sous forme de mod serveur pour Fabric. Il se connecte comme le plugin Paper et garde la même sécurité : niveaux, approbations, journal des actions et sauvegardes avant chaque changement.

## Installation {#install}

1. Il faut un serveur Fabric pour Minecraft 26.3, [Fabric API](https://modrinth.com/mod/fabric-api) et Java 25.
2. Placez `CraftMCP-Fabric-<version>.jar` et Fabric API dans `mods/`, puis redémarrez le serveur.
3. Lancez `/craftmcp pair` dans la console ou en jeu, et ouvrez le lien affiché.

La configuration est dans `config/craftmcp/config.yml`. Les paramètres sont les mêmes que sur Paper ([Configuration](/docs/config)) ; par défaut, l’IA peut utiliser `config/` et `server.properties`.

## Commandes et approbations {#commands}

`/craftmcp` (ou `/cmcp`) est réservé aux opérateurs de niveau 4 : `status`, `pair`, `backup`, `reload`. Les opérateurs de niveau 3 ou plus peuvent répondre aux approbations en jeu avec les boutons, ou avec `/craftmcp approve <id>` et `/craftmcp deny <id>`. La console peut toujours répondre.

## Ce que l’IA peut faire {#tools}

- `server_status`, `performance`, `list_players`, `list_mods`, `access_lists`
- `run_command` et `schedule_command`, avec les mêmes commandes dangereuses que sur Paper
- `message_players`, `give_item`, `teleport_player`, `moderate_player`, `world_rule`
- Sauvegardes des mondes : `backup_world`, `list_world_backups`, `restore_world`, `cancel_world_restore`, et copies vers un stockage compatible S3
- Journaux, fichiers de configuration et leurs sauvegardes, et `permissions` si LuckPerms est installé

## Différences avec Paper {#differences}

- Un monde Fabric est un seul dossier contenant toutes les dimensions : la sauvegarde contient tout le monde, et seul le monde entier peut être restauré (pas une zone).
- Les bannissements sont définitifs ; sur Fabric, `moderate_player` n’a pas de durée.
- Il n’y a pas d’outils de plugins (`list_plugins`, `install_plugin`), ni encore `world_stats`, `profile_server`, `player_info`, `player_inventory` ou `block_history`.
- Les actions en jeu utilisent les commandes vanilla et répondent donc comme elles.
