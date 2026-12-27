# Serveurs Fabric et NeoForge

CraftMCP existe aussi en mod serveur pour Fabric et pour NeoForge. Il se connecte comme le plugin Paper, propose les mêmes outils et garde la même sécurité : niveaux, approbations, journal d'audit et sauvegardes avant chaque modification.

## Installation {#install}

1. Il vous faut un serveur Fabric avec [Fabric API](https://modrinth.com/mod/fabric-api), ou un serveur NeoForge, pour Minecraft 1.21.1 – 26.4.1 (NeoForge : jusqu’à 26.3). Minecraft 1.21.x nécessite Java 21 ou plus récent, 26.x nécessite Java 25.
2. Sur la [page de téléchargement](/download), choisissez votre loader et votre version de Minecraft : `CraftMCP-Fabric-<version>+<minecraft>.jar` ou `CraftMCP-NeoForge-<version>+<minecraft>.jar`. Placez-le dans `mods/` (avec Fabric API sous Fabric) et redémarrez le serveur.
3. Lancez `/craftmcp pair` dans la console ou en jeu, et ouvrez le lien affiché.

La configuration est `config/craftmcp/config.yml`. Les réglages sont les mêmes que sur Paper ([Configuration](/docs/config)) ; les fichiers que l'IA peut utiliser sont `config/` et `server.properties` par défaut.

## Commandes et approbations {#commands}

`/craftmcp` (ou `/cmcp`) est réservé aux opérateurs de niveau 4 : `status`, `pair`, `backup`, `reload`. Les opérateurs de niveau 3 ou plus peuvent répondre aux approbations en jeu avec les boutons, ou avec `/craftmcp approve <id>` et `/craftmcp deny <id>`. La console peut toujours répondre.

## Ce que l'IA peut faire {#tools}

Les mêmes [outils](/docs/tools) que sur Paper, avec des mods à la place des plugins :

- `list_mods` : tous les mods, ou un mod avec sa description, ses auteurs, ses dépendances, son jar et ses fichiers de configuration.
- `mod_updates` et `install_mod` : les nouvelles versions sur CraftShelf et Modrinth pour ce loader et cette version de Minecraft, et leur installation (l'ancien jar est déplacé dans `config/craftmcp/old-jars`).
- `profile_server` montre le temps pris par chaque mod.
- `block_history` lit le [journal des blocs](/docs/config#block-log) de CraftMCP, car CoreProtect n'existe pas pour les mods.

## Différences avec Paper {#differences}

- Un monde est un seul dossier avec toutes ses dimensions, donc une sauvegarde contient le monde entier. Une zone peut quand même être restaurée dans une dimension (`dimension`, par ex. `the_nether`).
- Les règles du jeu portent les noms de la version de Minecraft : `keepInventory` avant 1.21.11, `keep_inventory` à partir de 1.21.11.
- Les actions en jeu utilisent les commandes vanilla, elles répondent donc comme ces commandes.
