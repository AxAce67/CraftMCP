# Notificações

O CraftMCP pode avisar quando há uma aprovação pendente e quando um servidor fica offline, para você não precisar ficar de olho no jogo.

## O que pode ser avisado {#events}

| Evento | Quando |
|---|---|
| Aprovação pendente | A IA quer fazer algo perigoso e está esperando uma resposta |
| Servidor offline | Um servidor ficou desconectado por 3 minutos |

## Configurar {#setup}

Abra o painel e vá em **Configurações → Notificações**. Cada evento pode ir para o Discord, por e-mail, ou ambos.

### Discord {#discord}

1. No Discord, abra as configurações do canal, depois **Integrações → Webhooks → Novo webhook**, e copie a URL do webhook.
2. Cole no campo do Discord da página de notificações e salve.
3. Clique em **Enviar um teste** para conferir.

Só endereços de webhooks do Discord são aceitos.

### E-mail {#email}

Os e-mails vão para o endereço da sua conta. Ative os eventos que quiser e clique em **Enviar um teste**.

## Responder {#answer}

A notificação tem um link para a página de Aprovações do painel, onde você pode aprovar ou recusar. Você também pode responder no jogo ou no console, como sempre. Vale a primeira resposta que chegar.

> As notificações têm um limite por minuto, então um servidor movimentado não lota o seu canal.
