# Mettre à jour

## Mettre à jour le plugin {#update}

1. Téléchargez le jar le plus récent depuis la [page de téléchargement](/download). Le journal des modifications est sur la même page.
2. Arrêtez le serveur.
3. Supprimez l’ancien `CraftMCP-Paper-*.jar` de `plugins/` et placez le nouveau.
4. Démarrez le serveur, puis vérifiez avec `/craftmcp status`.

La configuration, la connexion et les sauvegardes sont conservées : inutile de reconnecter le serveur.

> Un lien fixe pointe toujours vers le jar le plus récent, pratique pour les scripts : `{{origin}}/download/paper` (ou `/download/velocity`).

## Nouveaux paramètres {#settings}

CraftMCP ne réécrit pas votre `config.yml`. Quand une version ajoute un paramètre, la valeur par défaut s’applique tant que vous ne l’ajoutez pas vous-même. Les nouveaux paramètres figurent dans le journal des modifications.

## Être informé des mises à jour {#check}

Le journal de la [page de téléchargement](/download) et les [versions sur GitHub](https://github.com/AxAce67/CraftMCP/releases) listent toutes les versions. Pour être averti des nouvelles versions, suivez le dépôt GitHub (Watch → Custom → Releases).
