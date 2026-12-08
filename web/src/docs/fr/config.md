# Configuration

Tous les paramètres se trouvent dans `plugins/CraftMCP/config.yml` (sur Velocity, `plugins/craftmcp/config.yml`). Après une modification, exécutez `/craftmcp reload`.

## Connexion {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| Paramètre | |
|---|---|
| `relay.url` | Où le serveur se connecte. À changer uniquement pour un [relais que vous hébergez](/docs/self-hosting) |
| `relay.token` | Rempli par `/craftmcp pair`. Gardez-le secret : il permet de connecter un serveur en votre nom |
| `server-name` | Le nom que voit l’IA. Vide : le nom du dossier du serveur |

## Mode {#levels}

```yaml
mode: ask
max-mode: auto
calls-per-minute: 60
```

| Réglage | |
|---|---|
| `mode` | `read`, `ask`, `auto` ou `full`. Utilisé jusqu’à ce que vous choisissiez un mode sur le tableau de bord, et toujours avec un [relais que vous hébergez](/docs/self-hosting). Voir [Niveaux et approbations](/docs/levels#modes) |
| `max-mode` | Le mode le plus élevé que le tableau de bord peut choisir |
| `calls-per-minute` | Au plus ce nombre d’actions de l’IA par minute |

Sans `mode`, l’ancien `allowed-levels` est encore lu.

## Fichiers {#files}

```yaml
files:
  allowed:
    - plugins/
    - config/
    - server.properties
    - bukkit.yml
    - spigot.yml
    - commands.yml
    - permissions.yml
    - help.yml
  denied:
    - plugins/CraftMCP/
    - plugins/.paper-remapped/
  max-size-kb: 512
```

| Paramètre | |
|---|---|
| `files.allowed` | Chemins que l’IA peut lire et écrire. Les dossiers se terminent par `/`. Uniquement des fichiers de configuration (`.yml`, `.properties`, `.json`, `.toml`, ...) |
| `files.denied` | Jamais, même dans un dossier autorisé |
| `files.max-size-kb` | Les fichiers plus gros ne sont pas ouverts |

> Quoi que vous indiquiez ici, l’IA ne peut jamais sortir du dossier du serveur, suivre des liens, ni ouvrir des jars ou des mondes.

## Commandes {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| Paramètre | |
|---|---|
| `commands.dangerous` | Commandes qui nécessitent une approbation. Les espaces de noms (`minecraft:op`) sont couverts aussi. `"co rollback"` désigne la commande `co` avec `rollback` comme premier argument |
| `commands.output-ticks` | Durée de collecte de la sortie d’une commande, en ticks (1 tick = 50 ms) |

La liste par défaut sur Paper : `op`, `deop`, `stop`, `restart`, `reload`, `rl`, `ban`, `ban-ip`, `pardon`, `pardon-ip`, `kick`, `whitelist`, `save-off`, `kill`, `clear`, `fill`, `clone`, `setblock`, `execute`, `lp`, `luckperms`, `pex`, `permissions`, `plugman`, `worldedit`, `we`, `mv`, `multiverse-core`, `difficulty`, `gamerule`, `transfer`, ainsi que les commandes de retour en arrière, de restauration, de purge et d’annulation de CoreProtect (`co`, `core`, `coreprotect`).

Sur Velocity : `shutdown`, `end`, `stop`, `velocity`, `send`, `kick`, `ban`, `tempban`, `ipban`, `unban`, `lpv`, `luckpermsvelocity`, `lp`, `luckperms`, `plugman`, `alert`, `server`.

## Approbations et sauvegardes {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| Paramètre | |
|---|---|
| `approval.timeout-seconds` | Durée d’attente d’une réponse. Sans réponse, rien n’est exécuté |
| `backups.keep` | Nombre de sauvegardes de fichiers conservées dans `plugins/CraftMCP/backups` |
| `language` | Langue des messages : `auto` (la langue du jeu de chaque joueur), `en` ou `ja` |

## Journal des blocs {#block-log}

CraftMCP enregistre qui casse, pose et utilise des blocs (coffres, portes, boutons, leviers, ...) pour `block_history`. Sur Paper, seulement quand CoreProtect n'est pas installé ; avec CoreProtect, ce sont ses enregistrements qui servent.

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| Réglage | |
|---|---|
| `block-log.enabled` | `false` : ne rien enregistrer |
| `block-log.keep-days` | Nombre de jours de conservation (365 au plus). Les fichiers sont dans `block-log/` du dossier de CraftMCP, un par jour |

## Sauvegardes des mondes {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| Paramètre | |
|---|---|
| `world-backups.keep` | Nombre de sauvegardes conservées par monde dans `backups/worlds` |
| `world-backups.daily-at` | Sauvegarde chaque jour à cette heure de l’horloge du serveur, p. ex. `"04:00"`. Vide : seulement sur demande |
| `world-backups.worlds` | Les mondes inclus dans la sauvegarde quotidienne. Vide : tous |

### Stockage externe {#storage}

Chaque sauvegarde de monde peut aussi être copiée vers un stockage compatible S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...) : perdre le disque ne fait pas perdre les sauvegardes.

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| Paramètre | |
|---|---|
| `storage.endpoint` | L’adresse du stockage. Vide : désactivé |
| `storage.region` | La région du bucket ; `auto` pour R2 |
| `storage.bucket` | Le bucket |
| `storage.access-key`, `storage.secret-key` | Une clé d’accès qui peut lire, écrire, lister et supprimer dans le bucket. À la place de `secret-key`, la variable d’environnement `CRAFTMCP_STORAGE_SECRET_KEY` fonctionne aussi |
| `storage.prefix` | Placé devant chaque nom de fichier. Par défaut : le nom du serveur et `/` |
| `storage.path-style` | `true` : `https://endpoint/bucket/file`. `false` : `https://bucket.endpoint/file` |
| `storage.keep` | Copies conservées par monde dans le stockage. Par défaut : comme `keep` |

Une sauvegarde présente uniquement dans le stockage apparaît quand même dans `list_world_backups` et sur le tableau de bord, et `restore_world` la télécharge d’abord. L’IA ne peut jamais lire `plugins/CraftMCP/`, donc les clés restent hors de sa portée.
