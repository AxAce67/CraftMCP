# Bien démarrer

CraftMCP relie votre serveur Paper, Purpur, Folia, Velocity, Fabric ou NeoForge à des assistants IA comme Claude et ChatGPT. L’installation prend environ cinq minutes.

> Il faut Paper, Purpur ou Folia 1.20.6 – 26.x, ou Velocity 3.4 ou plus récent, et Java 21 ou plus récent (Velocity 4.x nécessite Java 25).

## 1. Installer le plugin {#install}

Téléchargez le jar depuis la [page de téléchargement](/download), placez-le dans le dossier `plugins/` du serveur et redémarrez le serveur.

- Paper, Purpur et Folia : `CraftMCP-Paper-<version>.jar`
- Velocity : `CraftMCP-Velocity-<version>.jar` (voir [Réseaux Velocity](/docs/velocity))
- Fabric et NeoForge : `CraftMCP-Fabric-<version>+<minecraft>.jar` ou `CraftMCP-NeoForge-<version>+<minecraft>.jar` pour votre version de Minecraft (1.21.1 – 26.4.1 ; NeoForge : jusqu’à 26.3), dans `mods/` (voir [Serveurs Fabric et NeoForge](/docs/fabric))

Au premier démarrage, CraftMCP crée `plugins/CraftMCP/config.yml`. Inutile de modifier quoi que ce soit pour l’instant.

## 2. Connecter le serveur {#pair}

Exécutez ceci dans la console, ou en jeu en tant qu’opérateur :

```
/craftmcp pair
```

Un code et un lien s’affichent. Ouvrez le lien, connectez-vous (avec un code reçu par e-mail, une clé d’accès, Discord, GitHub ou Google) et confirmez. Le serveur est maintenant relié à votre compte. Le code est valable 10 minutes.

Vérifiez la connexion avec `/craftmcp status`.

> Le serveur se connecte vers l’extérieur à CraftMCP : aucun port à ouvrir.

## 3. Ajouter CraftMCP à votre IA {#connect}

Ajoutez cette URL à votre client IA comme serveur MCP distant. La première fois, le client ouvre un navigateur pour que vous vous connectiez et choisissiez les serveurs qu’il peut utiliser.

:::clients

Autres clients : ajoutez l’URL ci-dessus comme serveur MCP distant (HTTP).

## 4. Demander quelque chose {#ask}

Parlez à l’IA avec vos propres mots. Elle choisit les outils nécessaires.

- « Le serveur rame depuis ce matin. Trouve pourquoi. »
- « Quels plugins ont des mises à jour ? Mets-les à jour et redémarre cette nuit à 4 h. »
- « Qui a cassé les blocs près du spawn hier ? » (avec CoreProtect)
- « Règle la distance d’affichage sur 8 et montre-moi la modification. »
- « Sauvegarde le monde, puis dis-moi sa taille. »

Les serveurs commencent en mode Demander d’abord : l’IA peut observer et modifier les fichiers de configuration, avec une sauvegarde préalable, et les commandes et actions dangereuses attendent votre approbation. Changez le mode sur le tableau de bord ; voir [Niveaux et approbations](/docs/levels).
