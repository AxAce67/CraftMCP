# Réseaux Velocity

Sur un réseau, le proxy et chaque serveur derrière lui se connectent séparément. L’IA les voit comme des serveurs distincts.

## Installation {#install}

1. Placez `CraftMCP-Velocity-<version>.jar` dans le dossier `plugins/` du proxy et redémarrez-le.
2. Placez `CraftMCP-Paper-<version>.jar` dans chaque serveur derrière le proxy (Paper, Purpur, Folia) que l’IA doit utiliser.
3. Exécutez `/craftmcp pair` sur le proxy et sur chaque serveur.

La configuration du proxy est `plugins/craftmcp/config.yml` (en minuscules, contrairement à Paper).

## Ce que l’IA peut faire sur le proxy {#tools}

- `proxy_status` : version, mémoire et joueurs du proxy, et pour chaque serveur derrière lui s’il répond, sa version, ses joueurs et sa latence.
- `list_players` : les joueurs avec leur serveur, leur ping et leur version.
- `performance`, `profile_server`, `player_info`, `list_plugins`, `plugin_updates`, `install_plugin`, `permissions` (avec LuckPerms sur le proxy).
- Journaux, fichiers de configuration (`velocity.toml` et `plugins/`) et sauvegardes, comme sur Paper.
- `run_command` et `schedule_command` pour les commandes du proxy comme `glist` et `send`.

Voir [Outils](/docs/tools#velocity) pour la liste complète.

## Approbations sur le proxy {#approvals}

Velocity n’a pas d’opérateurs : donnez `craftmcp.approve` avec un plugin de permissions comme LuckPerms :

```
/lpv user Steve permission set craftmcp.approve true
```

La console du proxy peut toujours répondre. Parmi les commandes dangereuses du proxy : `shutdown`, `send`, `kick`, `ban`, `server` et `alert`.

## Conseils {#tips}

- Renseignez `server-name` dans chaque configuration pour que l’IA distingue les serveurs (par exemple `lobby`, `survival`).
- Regroupez-les dans un [projet](/docs/dashboard#projects) et limitez les applications IA qui peuvent l’utiliser.
