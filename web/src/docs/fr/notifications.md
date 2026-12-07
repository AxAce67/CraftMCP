# Notifications

CraftMCP peut vous prévenir quand une approbation est en attente et quand un serveur se déconnecte, pour que vous n’ayez pas à surveiller le jeu.

## Ce qui peut être notifié {#events}

| Événement | Quand |
|---|---|
| Approbation en attente | L’IA veut faire quelque chose de dangereux et attend une réponse |
| Serveur hors ligne | Un serveur est déconnecté depuis 3 minutes |

## Configuration {#setup}

Ouvrez le tableau de bord, puis **Paramètres → Notifications**. Chaque événement peut être envoyé sur Discord, par e-mail, ou les deux.

### Discord {#discord}

1. Dans Discord, ouvrez les paramètres du salon, puis **Intégrations → Webhooks → Nouveau webhook**, et copiez l’URL du webhook.
2. Collez-la dans le champ Discord de la page des notifications et enregistrez.
3. Cliquez sur **Envoyer un test** pour vérifier.

Seules les adresses de webhooks Discord sont acceptées.

### E-mail {#email}

Les e-mails sont envoyés à l’adresse de votre compte. Activez les événements voulus et cliquez sur **Envoyer un test**.

## Répondre {#answer}

La notification renvoie vers la page Approbations du tableau de bord, où vous pouvez approuver ou refuser. Vous pouvez aussi répondre en jeu ou dans la console comme d’habitude. La première réponse reçue fait foi.

> Le nombre de notifications par minute est limité : un serveur très actif ne submergera pas votre salon.
