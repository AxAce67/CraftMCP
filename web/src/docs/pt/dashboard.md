# Painel

O [painel]({{origin}}/dashboard) mostra seus servidores, o que a IA fez e quais apps de IA estão conectados.

## Servidores {#servers}

Os servidores que você conectou, com se estão online, o modo da IA e a versão do plugin. Abra um servidor para ver as abas: **Visão geral** (o estado e o [modo da IA](/docs/levels#modes)), **Mundos**, **Atividade**, **Ferramentas** (se cada uma executa, precisa de aprovação ou está desligada) e **Configurações** (renomear, mover para outro projeto, remover). Remover um servidor o desconecta; rode `/craftmcp pair` para conectá-lo de novo.

## Ao vivo {#live}

**Atividade**, e a aba **Atividade** de cada servidor, mostram no topo o que a IA está fazendo agora: as ferramentas em execução com o tempo decorrido e as últimas que terminaram. O histórico abaixo cresce sem recarregar. Enquanto a IA trabalha, a página do servidor também mostra isso ao lado do nome.

## Backups dos mundos {#worlds}

Na página de um servidor você pode fazer backup dos mundos agora e voltar um mundo para um backup. Voltar precisa de aprovação (você pode responder ali mesmo ou no jogo) e acontece na próxima vez que o servidor iniciar; até lá nada muda. Veja [Ferramentas](/docs/tools#worlds).

## Projetos {#projects}

Projetos agrupam servidores, por exemplo produção e testes. Cada app de IA pode ser limitado a alguns projetos, assim um assistente de testes não consegue mexer na produção.

- Crie e renomeie projetos em **Gerenciar projetos**.
- Mova um servidor para outro projeto pela página dele.
- Escolha os projetos de um app ao permiti-lo, ou depois em **Apps de IA**.

## Aprovações {#approvals}

Ações esperando resposta. Aprove ou negue aqui, como no jogo. Veja [Níveis e aprovações](/docs/levels#approve).

## Atividade {#activity}

O que seus apps de IA fizeram nos últimos 90 dias: hora, servidor, ferramenta, app, resultado e duração. O CraftMCP não guarda os argumentos nem os resultados; o registro completo de cada chamada fica em `plugins/CraftMCP/audit.log` no servidor.

## Apps de IA {#apps}

A URL do servidor MCP para adicionar a um cliente de IA, e os clientes de IA que entraram. Mude quais projetos cada app pode usar, ou desconecte-o. Um app desconectado precisa entrar de novo.

## Configurações {#settings}

- **Geral**: seu nome, seu e-mail e o idioma.
- **Notificações**: Discord e e-mail; veja [Notificações](/docs/notifications).
- **Segurança**: formas de entrar (passkeys, Discord, GitHub, Google) e dispositivos conectados.
- **Conta**: excluir a conta.
