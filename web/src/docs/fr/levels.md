# Niveaux et approbations

C’est vous qui décidez de ce que l’IA peut faire sur chaque serveur. L’IA ne peut pas le changer elle-même.

## Les quatre niveaux {#levels}

| Niveau | Ce que l’IA peut faire |
|---|---|
| `read` | Consulter l’état, les journaux, les joueurs, les plugins et les fichiers de configuration |
| `modify` | Modifier les fichiers de configuration (avec sauvegarde préalable), restaurer des sauvegardes, sauvegarder des mondes |
| `command` | Exécuter et planifier des commandes console |
| `dangerous` | Des commandes comme `op`, `stop` et `ban`, et l’installation de plugins. Attend toujours une approbation |

Définissez-les avec `allowed-levels` dans `plugins/CraftMCP/config.yml` :

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

Puis exécutez `/craftmcp reload`. La valeur par défaut est `[read, modify]`.

> `dangerous` ne fonctionne qu’avec `command` : les commandes dangereuses sont elles aussi des commandes console.

## Quelles commandes sont dangereuses {#dangerous}

La liste se trouve dans `commands.dangerous` de la configuration. Elle contient d’emblée les commandes difficiles à annuler ou qui changent qui peut faire quoi : `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, les plugins de permissions (`lp`, `luckperms`), WorldEdit, Multiverse, les retours en arrière de CoreProtect, etc. Voir [Configuration](/docs/config#commands) pour la liste complète.

Les formes avec espace de noms comme `minecraft:op` comptent aussi. Une entrée de deux mots comme `co rollback` ne vise cette commande que lorsque son premier argument est celui-ci : `co lookup` n’est donc pas concerné.

## Approuver {#approve}

Quand l’IA veut exécuter quelque chose de dangereux, elle attend. Les personnes ayant la permission `craftmcp.approve` (les opérateurs par défaut) voient ceci en jeu :

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

Vous pouvez répondre à trois endroits :

- **En jeu** : cliquez sur [Approve] ou [Deny].
- **Dans la console** : `/craftmcp approve 3` ou `/craftmcp deny 3`.
- **Sur le tableau de bord** : dans Approbations.

Sans réponse dans le délai `approval.timeout-seconds` (90 par défaut), rien n’est exécuté. Vous pouvez aussi être averti des approbations en attente sur Discord ou par e-mail : voir [Notifications](/docs/notifications).

## Ce que l’IA ne peut jamais faire {#never}

- Ouvrir des fichiers hors des dossiers autorisés, ou suivre des liens qui en sortent.
- Lire ou écrire des jars, des mondes ou la configuration de CraftMCP avec les outils de fichiers. Les mondes ne sont lus que par `backup_world`, et les jars ne changent que via `install_plugin`, avec approbation.
- Voir les secrets : les mots de passe, jetons, clés et webhooks des fichiers de configuration s’affichent sous la forme `<hidden:N>` et sont conservés tels quels à l’écriture.

Chaque appel est consigné dans `plugins/CraftMCP/audit.log` et dans l’activité du [tableau de bord](/docs/dashboard).
