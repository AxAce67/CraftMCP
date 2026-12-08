# Solução de problemas

## O servidor não conecta {#connect}

Execute `/craftmcp status`. Se estiver desconectado, ele também mostra o último erro.

- **Sem token**: execute `/craftmcp pair` e conclua no navegador.
- **O token foi recusado**: o servidor foi removido no painel, ou o token mudou. Conecte de novo.
- **O relay não é alcançado**: o servidor precisa conseguir se conectar para fora com `craftmcp.aki.sh` na porta 443. Verifique o firewall do host. A maioria das hospedagens permite por padrão.

Depois de mudar o `config.yml`, execute `/craftmcp reload`.

## A conexão por código falha {#pair}

- O código vale por 10 minutos. Execute `/craftmcp pair` de novo para gerar outro.
- Só uma conexão por vez pode estar em andamento em um servidor. Espere a primeira terminar ou expirar.
- `relay.url` precisa estar definido na configuração. O padrão é o relay hospedado.

## A IA não vê meu servidor {#not-seen}

- Confira no [painel](/docs/dashboard) se o servidor está online.
- O app de IA pode estar limitado a alguns [projetos](/docs/dashboard#projects). Confira em **Apps de IA**.
- Alguns clientes só carregam a lista de ferramentas ao iniciar. Reinicie o cliente ou comece uma conversa nova.

## A IA diz que não tem permissão {#not-allowed}

O modo do servidor não permite. Escolha outro modo na página do servidor no painel. Um modo acima de `max-mode` pode ser escolhido depois de aumentar `max-mode` em `plugins/CraftMCP/config.yml` e rodar `/craftmcp reload`. Veja [Níveis e aprovações](/docs/levels#modes).

Se a IA disser que um arquivo está fora dos caminhos permitidos, adicione-o a `files.allowed` (veja [Configuração](/docs/config#files)). Jars, mundos e a pasta do próprio CraftMCP nunca podem ser abertos.

## As aprovações não aparecem {#approvals}

- Só jogadores com `craftmcp.approve` as veem. Operadores têm por padrão; no Velocity, dê com um plugin de permissões.
- Se ninguém com a permissão estiver online, responda no console ou no painel, ou configure as [notificações](/docs/notifications).
- Uma aprovação expira depois de `approval.timeout-seconds` (90 s), e a ação não é executada.

## Uma mudança quebrou algo {#undo}

Toda mudança em arquivo tem backup antes. Peça à IA para "desfazer a última mudança no server.properties", ou olhe em `plugins/CraftMCP/backups/`. Um plugin substituído por `install_plugin` fica em `plugins/CraftMCP/old-jars/`.

## Ainda não resolveu {#help}

[Relate o problema no GitHub](https://github.com/AxAce67/CraftMCP/issues) com a saída de `/craftmcp status` e as linhas relevantes do log do servidor. Não inclua seu `relay.token`.
