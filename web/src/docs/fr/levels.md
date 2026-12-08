# Niveaux et approbations

C’est vous qui décidez de ce que l’IA peut faire sur chaque serveur. L’IA ne peut pas le changer elle-même.

## Quatre modes {#modes}

Choisissez un mode pour chaque serveur sur sa page du [tableau de bord](/docs/dashboard). Il s’applique aussitôt.

| Mode | Regarder | Modifier les fichiers de configuration | Commandes console | Actions dangereuses |
|---|---|---|---|---|
| Regarder seulement (`read`) | ✓ | — | — | — |
| Demander d’abord (`ask`) | ✓ | ✓ | Approbation | Approbation |
| Automatique (`auto`) | ✓ | ✓ | ✓ | Approbation |
| Accès complet (`full`) | ✓ | ✓ | ✓ | ✓ |

Les serveurs commencent en Demander d’abord.

### Le mode le plus élevé {#max-mode}

Le tableau de bord peut choisir jusqu’à `max-mode` dans `plugins/CraftMCP/config.yml`, qui vaut `full` au départ : les quatre modes peuvent être choisis. Choisir Accès complet demande une confirmation et de prouver à nouveau que c’est vous, avec une clé d’accès ou un code par e-mail ; un e-mail est envoyé à l’adresse de votre compte quand il est activé. Pendant cinq minutes après avoir prouvé que c’est vous, une simple confirmation suffit, et les changements à la suite sont regroupés en un seul e-mail. Une session volée ne suffit pas à l’activer, et il ne peut pas changer à votre insu. Pour que le tableau de bord ne puisse pas du tout choisir Accès complet, mettez `max-mode` à `auto`.

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # utilisé jusqu’à ce que vous choisissiez sur le tableau de bord
max-mode: auto   # empêche de choisir Accès complet sur le tableau de bord
```

Lancez ensuite `/craftmcp reload`. Les configurations d’avant 0.4.0 fonctionnent toujours : `allowed-levels: [read]` devient Regarder seulement, `[read, modify]` Demander d’abord, et une liste avec `command` Automatique.

## Ce que compte chaque action {#levels}

| Niveau | Ce que l’IA peut faire |
|---|---|
| `read` | Voir l’état, les journaux, les joueurs, les plugins et les fichiers de configuration |
| `modify` | Modifier les fichiers de configuration (une sauvegarde est faite avant), restaurer des sauvegardes, sauvegarder les mondes |
| `command` | Lancer et programmer des commandes console |
| `dangerous` | Des commandes comme `op`, `stop` et `ban`, installer des plugins, restaurer des mondes et modifier les fichiers de configuration qui décident des permissions et de l’accès |

## Quelles commandes sont dangereuses {#dangerous}

La liste se trouve dans `commands.dangerous` de la configuration. Elle contient d’emblée les commandes difficiles à annuler ou qui changent qui peut faire quoi : `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, les plugins de permissions (`lp`, `luckperms`), WorldEdit, Multiverse, les retours en arrière de CoreProtect, etc. Voir [Configuration](/docs/config#commands) pour la liste complète.

Les formes avec espace de noms comme `minecraft:op` comptent aussi. Une entrée de deux mots comme `co rollback` ne vise cette commande que lorsque son premier argument est celui-ci : `co lookup` n’est donc pas concerné.

## Fichiers qui demandent une approbation {#sensitive-files}

Les fichiers qui décident qui peut faire quoi et comment on accède au serveur comptent comme dangereux, même s’ils sont des fichiers de configuration : ils attendent une approbation dans tous les modes sauf Accès complet. Ce sont `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` et les dossiers de LuckPerms, Essentials, GroupManager, Geyser, Floodgate et plugins semblables. Restaurer une sauvegarde de ces fichiers est pareil.

Parmi les commandes dangereuses, `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` et quelques autres attendent toujours une approbation, même si la liste de la configuration les omet.

## Approuver {#approve}

Quand l’IA veut faire quelque chose qui demande une approbation dans le mode choisi, elle attend. Toute personne ayant la permission `craftmcp.approve` (les opérateurs par défaut) voit ceci en jeu :

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

Vous pouvez répondre à trois endroits :

- **En jeu** : cliquez sur [Approve] ou [Deny].
- **Dans la console** : `/craftmcp approve 3` ou `/craftmcp deny 3`.
- **Sur le tableau de bord** : dans Approbations. Pour une modification de fichier de configuration, les lignes modifiées (un diff) sont aussi affichées, mots de passe et autres secrets toujours masqués.

Sans réponse dans le délai `approval.timeout-seconds` (90 par défaut), rien n’est exécuté. Vous pouvez aussi être averti des approbations en attente sur Discord ou par e-mail : voir [Notifications](/docs/notifications).

## Ce que l’IA ne peut jamais faire {#never}

- Ouvrir des fichiers hors des dossiers autorisés, ou suivre des liens qui en sortent.
- Lire ou écrire des jars, des mondes ou la configuration de CraftMCP avec les outils de fichiers. Les mondes ne sont lus que par `backup_world`, et les jars ne changent que via `install_plugin`, avec approbation.
- Voir les secrets : les mots de passe, jetons, clés et webhooks des fichiers de configuration s’affichent sous la forme `<hidden:N>` et sont conservés tels quels à l’écriture.

Chaque appel est consigné dans `plugins/CraftMCP/audit.log` et dans l’activité du [tableau de bord](/docs/dashboard).
