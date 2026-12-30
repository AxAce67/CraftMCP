## 0.5.2

### Corrections

- Les fichiers jar pour Paper et Velocity incluent désormais la licence de bStats

## 0.5.1

### Corrections

- Lors de la restauration de deux mondes dont les dossiers avaient des noms proches, une copie du monde d’origine pouvait écraser l’autre
- Après une interruption, le serveur pouvait refaire une restauration déjà terminée ou redémarrer sans l’un des mondes
- Lorsqu’un numéro d’approbation était réutilisé, la nouvelle demande pouvait expirer à la date limite de la précédente

## 0.5.0

### Ajouts

- Fabric fonctionne sur toutes les versions de Minecraft de la 1.21.1 à la 26.4.1, et NeoForge de la 1.21.1 à la 26.3. Les nouvelles sont celles de la 1.21.2 à la 1.21.10, la 26.1 et la 26.1.1, et sur Fabric la 26.4 et la 26.4.1

## 0.4.9

### Corrections

- Une sauvegarde du monde pouvait contenir un fichier que le serveur était encore en train d’écrire, illisible après la restauration

## 0.4.8

### Ajouts

- `plugin_updates` et `install_plugin` cherchent et installent aussi des plugins depuis CraftShelf (shelf.aki.sh). Sur Fabric et NeoForge, ce sont `mod_updates` et `install_mod`

### Modifications

- Ce qui est à la fois sur CraftShelf et sur Modrinth est pris sur CraftShelf

### Corrections

- `/craftmcp reload` avec une erreur dans `config.yml` coupait la connexion
- Sur Paper, `/craftmcp pair` avec une erreur dans `config.yml` écrasait le fichier
- Sur Fabric et NeoForge, une erreur dans `config.yml` pouvait empêcher le serveur de démarrer

## 0.4.7

### Modifications

- Nouvelle présentation du chat : une marque indique si l’action a réussi, `/craftmcp status` et l’aide sont plus lisibles, et les commandes sont cliquables
- L’aide sur Velocity n’affiche plus `backup`, qui n’existe que sur les serveurs

## 0.4.6

### Modifications

- Modifier `spigot.yml` et `config/paper-global.yml` demande maintenant une approbation
- Les demandes montrent tout ce que l’IA a demandé, et toujours le vrai fichier ou plugin. Un bannissement de durée peu claire est refusé
- Les nouveaux serveurs demandent aussi avant `worldborder set`, `fillbiome`, `place`, `damage` et quelques autres. Sur les serveurs existants, ajoutez-les à `commands.dangerous` dans `config.yml`
- Un `max-mode` inconnu vaut maintenant `mode`, et non `full`

### Corrections

- L’IA pouvait approuver ses propres demandes en lisant le numéro dans le journal du serveur. Mettez à jour si vous utilisez le mode Automatique
- `return run`, les alias de `commands.yml` et les autres noms d’une commande échappaient à la vérification qui demande votre accord. Les messages qui lancent une commande au clic et les blocs de commande la demandent aussi
- Quand la connexion se coupait sans prévenir, le plugin ne le remarquait pas. Il se reconnecte maintenant en deux minutes environ. Deux serveurs avec le même jeton (un dossier copié) ne s’expulsent plus sans fin
- `read_logs` ne pouvait pas lire un journal aux caractères abîmés, et une recherche montrait aussi des erreurs sans rapport
- Certaines applications d’IA s’affichaient comme « unknown client »

## 0.4.5

### Ajouts

- Les versions Paper et Velocity envoient des statistiques d’utilisation anonymes à bStats. Pour les désactiver : `plugins/bStats/config.yml` (sur Velocity, `config.txt`)

### Corrections

- Certaines façons d’écrire une commande de console échappaient à la vérification qui demande votre accord ou refuse la commande. Les commandes planifiées sont vérifiées de la même façon et ne s’exécutent pas en mode Regarder seulement
- Certains mots de passe, jetons et adresses de webhook des fichiers de configuration n’étaient pas cachés à l’IA
- La sauvegarde d’un monde signale désormais les fichiers qu’elle n’a pas pu lire, et le nettoyage des anciennes sauvegardes ne supprime que celles créées par CraftMCP
- Si la restauration d’une zone échoue en cours de route, le monde est remis dans son état d’avant. Les gros chunks stockés dans leurs propres fichiers sont aussi restaurés
- Une connexion défectueuse pouvait arrêter le relais pour tout le monde. Si vous utilisez votre propre relais, mettez-le à jour

## 0.4.4

Les sauvegardes faites sur 26.1 ou plus récent avant cette version ne contiennent que l'Overworld. Refaites une sauvegarde après la mise à jour.

### Corrections

- Sur Paper 26.1 et suivants, les sauvegardes de monde ne contenaient que le terrain de l'Overworld. Depuis 26.1, le Nether, l'End, `level.dat` et les données des joueurs sont dans le dossier du monde et étaient oubliés, si bien qu'une restauration ne les rétablissait pas. Désormais tout le dossier du monde est sauvegardé et restauré d'un bloc, et la restauration d'une zone précise sa dimension (par ex. `world_nether`)

## 0.4.3

Le relais n’exécute plus `update_craftmcp` de 0.4.1 et 0.4.2. Remplacez ces jars à la main une fois ; à partir de 0.4.3, le bouton de mise à jour fonctionne.

### Corrections

- Sur Paper et Velocity, `update_craftmcp` (le bouton de mise à jour du tableau de bord) déplaçait l’ancien jar puis échouait avant de mettre le nouveau, laissant le serveur sans CraftMCP. `install_plugin` pouvait perdre le jar d’un plugin de la même façon lors d’une mise à jour. Le remplacement d’un jar est désormais tout ou rien : en cas d’échec, l’ancien jar est remis en place

## 0.4.2

L’Accès complet peut être choisi directement sur le tableau de bord.

### Modifications

- `max-mode` vaut désormais `full` par défaut. Choisir Accès complet demande une confirmation et de prouver à nouveau que c’est vous, avec une clé d’accès ou un code par e-mail
- Activer l’Accès complet envoie un e-mail à l’adresse de votre compte, quels que soient les autres choix de notification
- Les serveurs existants ont `max-mode: auto` dans leur `config.yml`. Pour choisir Accès complet sur le tableau de bord, passez-le à `full` et lancez `/craftmcp reload`
- Le tableau de bord affiche tout de suite, sans recharger, les serveurs qui se connectent ou se déconnectent, les changements de mode et les approbations. Les durées comme « il y a 5 secondes » continuent d’avancer

## 0.4.1

Mettez à jour CraftMCP depuis le tableau de bord ou en le demandant à l’IA.

### Ajouts

- Nouvel outil `update_craftmcp` : CraftMCP se met à jour lui-même depuis ses versions GitHub, sur Paper, Velocity, Fabric et NeoForge. Il choisit le jar du serveur (et, pour les mods, sa version de Minecraft), le vérifie avec les SHA-256 de la version et déplace l’ancien jar dans `old-jars`. Il demande une approbation comme l’installation d’un plugin, et s’applique au prochain redémarrage
- Le tableau de bord signale une version plus récente de CraftMCP, dans la liste des serveurs et sur la page du serveur, avec un bouton pour mettre à jour

## 0.4.0

Choisissez sur le tableau de bord, pour chaque serveur, la liberté d’action de l’IA.

### Ajouts

- Quatre modes : Regarder seulement, Demander d’abord, Automatique et Accès complet. Demander d’abord, le mode par défaut, laisse l’IA modifier seule les fichiers de configuration et attend votre approbation avant les commandes console et les actions dangereuses. Automatique n’attend que pour les actions dangereuses. Accès complet ne demande rien
- Choisissez le mode sur la page du serveur dans le tableau de bord. Il s’applique aussitôt, sans redémarrage ni modification de fichier
- Le tableau de bord peut choisir jusqu’à `max-mode` dans le `config.yml` du serveur, `auto` par défaut. L’accès complet demande de l’augmenter sur le serveur lui-même : quelqu’un qui prendrait votre compte CraftMCP ne pourrait pas laisser le champ libre à l’IA

### Modifications

- `allowed-levels` est remplacé par `mode`. Les anciennes configurations fonctionnent toujours : `[read]` devient Regarder seulement, `[read, modify]` Demander d’abord, et une liste avec `command` Automatique
- Des réglages comme `force-key-authentication = true` ou une clé qui désigne un fichier ne sont plus cachés à l’IA comme des secrets. Des mots comme `author` ne comptent plus non plus comme secrets
- Le tableau de bord est plus facile à parcourir. La page d’un serveur est découpée en onglets (Aperçu, Mondes, Activité, Outils, Réglages). Ce que fait l’IA en ce moment passe dans Activité, et l’historique, l’onglet Activité du serveur et les chiffres de la liste des serveurs se mettent à jour sans recharger. L’URL du serveur MCP est sur la page Applications d’IA, et sur la liste des serveurs seulement tant qu’aucune application n’est connectée

## 0.3.2

Voyez ce que change un fichier avant de l’approuver.

### Ajouts

- Quand l’IA veut modifier un fichier de configuration qui demande une approbation, la page Approbations du tableau de bord affiche les lignes modifiées (un diff) : retirées en rouge, ajoutées en vert. Les mots de passe et autres valeurs secrètes restent masqués, comme pour l’IA
- En jeu et dans la console, la demande indique le fichier et le nombre de lignes modifiées, par exemple `write_file server.properties (+2 -2 lines)`

## 0.3.1

Corrections de sécurité. Mettez à jour dès que possible.

### Modifications

- Modifier les fichiers qui décident des permissions et de l’accès demande maintenant le niveau `dangerous` et l’approbation d’un admin à chaque fois, même si `modify` est autorisé : `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, et les dossiers de LuckPerms, Essentials, GroupManager, Geyser, Floodgate et plugins semblables. Avant, l’IA pouvait les modifier avec `modify` seul, par exemple pour permettre à tout le monde d’utiliser `op`
- `op`, `deop`, `stop`, `execute`, `function`, `schedule`, `sudo`, `lp`, `lpv`, `lpb`, `shutdown`, `end`, `velocity reload` et quelques autres demandent toujours une approbation, même si `commands.dangerous` d’un ancien `config.yml` les omet
- Les demandes d’approbation de modification de fichier affichent le chemin et la taille au lieu du fichier entier

### Corrections

- Un fichier dans des dossiers qui n’existent pas encore ne peut plus être écrit à travers un lien symbolique qui mène hors du dossier du serveur

## 0.3.0

Les mêmes outils partout.

### Ajouts

- Prise en charge de NeoForge : un mod côté serveur, comme celui pour Fabric
- Fabric et NeoForge fonctionnent maintenant sur Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 et 26.3, avec un jar par version (`CraftMCP-Fabric-0.3.0+1.21.1.jar`, ...). La page de téléchargement demande la version de Minecraft
- Les mods ont les mêmes outils que Paper : `world_stats`, `world_settings`, `profile_server` (temps par mod), `player_info`, `player_inventory`, `block_history`, `list_mods` avec les détails, `mod_updates` et `install_mod` depuis Modrinth, des bannissements qui prennent fin après quelques minutes, et la restauration d'une zone dans une dimension (`dimension`)
- `block_history` fonctionne sans CoreProtect : CraftMCP tient son propre journal des blocs (qui a cassé, posé ou utilisé quels blocs), un fichier par jour pendant 30 jours par défaut (`block-log` dans `config.yml`). Si CoreProtect est installé, il est utilisé comme avant
- Velocity : `performance` (mémoire, ramasse-miettes, CPU et threads du proxy) et `profile_server` (temps par plugin sur les threads réseau et d'événements du proxy)
- `/download/fabric/<minecraft>` et `/download/neoforge/<minecraft>` mènent au jar le plus récent pour une version de Minecraft

## 0.2.0

Les mondes et le jeu.

### Ajouts

- `restore_world` : remet un monde depuis une sauvegarde, ou seulement une zone (fichiers de région entiers). La restauration est planifiée pendant que le serveur tourne et faite au démarrage suivant, avant le chargement des mondes ; le monde d'avant est gardé dans `backups/worlds/replaced`. Nécessite une approbation. `cancel_world_restore` annule une restauration planifiée
- Sauvegardes quotidiennes des mondes : `world-backups.daily-at` dans `config.yml` (par exemple `"04:00"`), avec `world-backups.keep` et `world-backups.worlds`. `/craftmcp backup [world]` sauvegarde tout de suite
- Nouveaux outils pour le jeu : `message_players`, `give_item`, `teleport_player`, `moderate_player` (avertir, expulser, bannir pour un temps ou pour toujours, débannir) et `world_rule` (heure, météo, difficulté, règles du jeu, bordure du monde). Les expulsions, bannissements, la difficulté, les règles du jeu et la bordure nécessitent une approbation
- `/craftmcp status` affiche une restauration de monde planifiée
- Velocity : `message_players` (tout le monde, un serveur backend ou un joueur), `send_players` (un joueur, ou tous ceux d'un serveur ; nécessite une approbation) et `kick_player`
- Prise en charge de Fabric : un mod côté serveur pour Minecraft 26.3 (avec Fabric API, Java 25). État, performances, joueurs, mods, listes d'accès, console et commandes planifiées, actions en jeu, sauvegardes et restaurations de mondes (mondes entiers), copies S3, fichiers et journaux, avec les mêmes niveaux, approbations et journal d'audit. `/craftmcp` en jeu et dans la console
- Prise en charge de Folia : le plugin Paper fonctionne aussi sur Folia. Ce qui concerne un joueur s'exécute dans sa région, `performance` affiche le TPS de chaque région et `profile_server` échantillonne les threads de région. Folia ne peut pas enregistrer un monde à la demande, donc une sauvegarde y contient la dernière sauvegarde automatique
- Les sauvegardes de mondes peuvent aussi être copiées vers un stockage compatible S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), avec leur propre nombre conservé ; `restore_world` liste et récupère les sauvegardes présentes seulement dans le stockage
- Tableau de bord : une vue en direct des appels d'outils de l'IA pendant leur exécution (vue d'ensemble et chaque serveur), et les sauvegardes de mondes sur la page de chaque serveur : sauvegarder maintenant, remettre un monde (avec approbation sur place ou en jeu), annuler une restauration planifiée

### Modifications

- Les commandes planifiées sont enregistrées et reviennent après un redémarrage. Une commande unique dont l'heure est passée pendant que le serveur était arrêté est abandonnée ; une commande répétée passe à son heure suivante
- L'IA ne peut jamais lire `plugins/CraftMCP/`, même si la liste des refus de la configuration est modifiée
- Le niveau de base de `world_rule`, `moderate_player` et `send_players` est maintenant command, de sorte qu'un serveur qui autorise les commandes mais pas les actions dangereuses peut quand même utiliser leurs parties inoffensives

### Corrections

- Sur Velocity, `list_players` ne pouvait pas filtrer par serveur, car le relais utilise l'argument `server` pour choisir le serveur Minecraft. Le filtre s'appelle maintenant `backend`

## 0.1.0

La première version.

### Ajouts

- Des plugins Paper, Purpur (1.20.6 – 26.x) et Velocity (3.4+) qui relient votre serveur à CraftMCP, sans port à ouvrir
- Des outils pour l'IA : état et journaux du serveur, un profileur de piles pour le lag, les joueurs et leurs inventaires, les réglages du monde, les fichiers de configuration (sauvegardés avant chaque modification), les commandes de console et des commandes planifiées avec compte à rebours
- Plugins : trouver les mises à jour sur Modrinth et les installer, avec approbation
- Avec CoreProtect : qui a modifié un bloc. Avec LuckPerms : groupes et permissions
- Sauvegardes des mondes en fichiers zip
- Quatre niveaux (read, modify, command, dangerous), réglés dans `plugins/CraftMCP/config.yml`. Les commandes dangereuses attendent une approbation en jeu, dans la console ou sur le tableau de bord
