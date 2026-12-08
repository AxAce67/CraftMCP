# Níveis e aprovações

Você decide o que a IA pode fazer em cada servidor. A IA não pode mudar isso sozinha.

## Os quatro níveis {#levels}

| Nível | O que a IA pode fazer |
|---|---|
| `read` | Ver o status, os logs, os jogadores, os plugins e os arquivos de configuração |
| `modify` | Editar arquivos de configuração (com backup antes), restaurar backups, fazer backup de mundos |
| `command` | Executar e agendar comandos de console |
| `dangerous` | Comandos como `op`, `stop` e `ban`, instalar plugins e alterar os arquivos de configuração que decidem permissões e acesso. Sempre espera aprovação |

Defina-os com `allowed-levels` em `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

Depois execute `/craftmcp reload`. O padrão é `[read, modify]`.

> Comandos perigosos também precisam de `command`: eles são comandos de console.

## Quais comandos são perigosos {#dangerous}

A lista é `commands.dangerous` na configuração. Ela já vem com comandos difíceis de desfazer ou que mudam quem pode fazer o quê: `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, plugins de permissões (`lp`, `luckperms`), WorldEdit, Multiverse, os rollbacks do CoreProtect e outros. Veja [Configuração](/docs/config#commands) para a lista completa.

Formas com namespace, como `minecraft:op`, também contam. Uma entrada de duas palavras, como `co rollback`, só vale para esse comando quando o primeiro argumento é esse, então `co lookup` não é afetado.

## Arquivos que precisam de aprovação {#sensitive-files}

Os arquivos que decidem quem pode fazer o quê e como se entra no servidor não podem ser alterados só com `modify`. Eles precisam de `dangerous` e esperam aprovação toda vez: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` e as pastas de LuckPerms, Essentials, GroupManager, Geyser, Floodgate e plugins parecidos. Restaurar um backup desses arquivos também.

Dos comandos perigosos, `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` e alguns outros sempre esperam aprovação, mesmo que a lista da configuração não os inclua.

## Aprovar {#approve}

Quando a IA quer executar algo perigoso, ela espera. Quem tem a permissão `craftmcp.approve` (operadores, por padrão) vê isto no jogo:

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

Você pode responder em três lugares:

- **No jogo**: clique em [Approve] ou [Deny].
- **No console**: `/craftmcp approve 3` ou `/craftmcp deny 3`.
- **No painel**: em Aprovações. Em uma alteração de arquivo de configuração, também mostra as linhas que mudam (um diff), com senhas e outros segredos ainda ocultos.

Sem resposta dentro de `approval.timeout-seconds` (90 por padrão), nada é executado. Você também pode ser avisado de aprovações pendentes no Discord ou por e-mail: veja [Notificações](/docs/notifications).

## O que a IA nunca pode fazer {#never}

- Abrir arquivos fora das pastas permitidas, ou seguir links que saiam delas.
- Ler ou escrever jars, mundos ou as configurações do próprio CraftMCP com as ferramentas de arquivos. Os mundos só são lidos por `backup_world`, e os jars só mudam via `install_plugin`, com aprovação.
- Ver segredos: senhas, tokens, chaves e webhooks dos arquivos de configuração aparecem como `<hidden:N>` e são mantidos como estão quando o arquivo é escrito.

Cada chamada é registrada em `plugins/CraftMCP/audit.log` e na lista de atividade do [painel](/docs/dashboard).
