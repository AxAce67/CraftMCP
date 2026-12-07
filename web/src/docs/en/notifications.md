# Notifications

CraftMCP can tell you when an approval is waiting and when a server goes offline, so you do not have to watch the game.

## What you can be told {#events}

| Event | When |
|---|---|
| Approval waiting | The AI wants to run something dangerous and is waiting for an answer |
| Server offline | A server has been disconnected for 3 minutes |

## Set up {#setup}

Open the dashboard, then **Settings → Notifications**. Each event can be sent to Discord, by email, or both.

### Discord {#discord}

1. In Discord, open the channel's settings, then **Integrations → Webhooks → New Webhook**, and copy the webhook URL.
2. Paste it into the Discord field on the notifications page and save.
3. Press **Send a test** to check it.

Only Discord webhook addresses are accepted.

### Email {#email}

Emails go to the address of your account. Turn on the events you want and press **Send a test**.

## Answering {#answer}

A notification links to the dashboard's Approvals page, where you can approve or deny. You can also answer in game or in the console as usual. Whichever answer comes first counts.

> Notifications are limited to a few per minute, so a busy server does not flood your channel.
