# Painel

O [painel]({{origin}}/dashboard) mostra seus servidores, o que a IA fez e quais apps de IA estão conectados.

## Servidores {#servers}

Cada servidor conectado, se está online, sua versão e as ferramentas que oferece. Abra um servidor para renomeá-lo ou removê-lo. Remover desconecta o servidor; para conectá-lo de novo, execute `/craftmcp pair`.

## Projetos {#projects}

Projetos agrupam servidores, por exemplo produção e testes. Cada app de IA pode ser limitado a alguns projetos, assim um assistente de testes não consegue mexer na produção.

- Crie e renomeie projetos em **Gerenciar projetos**.
- Mova um servidor para outro projeto pela página dele.
- Escolha os projetos de um app ao permiti-lo, ou depois em **Apps de IA**.

## Aprovações {#approvals}

Ações perigosas esperando resposta. Aprove ou recuse aqui, como no jogo. Veja [Níveis e aprovações](/docs/levels#approve).

## Atividade {#activity}

O que seus apps de IA fizeram nos últimos 90 dias: hora, servidor, ferramenta, app, resultado e duração. O CraftMCP não guarda os argumentos nem os resultados; o registro completo de cada chamada fica em `plugins/CraftMCP/audit.log` no servidor.

## Apps de IA {#apps}

Os clientes de IA com que você entrou. Você pode mudar quais projetos cada app pode usar, ou desconectá-lo. Um app desconectado precisa entrar de novo.

## Configurações {#settings}

- **Geral**: seu nome, seu e-mail e o idioma.
- **Notificações**: Discord e e-mail; veja [Notificações](/docs/notifications).
- **Segurança**: formas de entrar (passkeys, Discord, GitHub, Google) e dispositivos conectados.
- **Conta**: excluir a conta.
