# Configuração

Todas as opções ficam em `plugins/CraftMCP/config.yml` (no Velocity, `plugins/craftmcp/config.yml`). Depois de uma mudança, execute `/craftmcp reload`.

## Conexão {#connection}

```yaml
relay:
  url: "wss://craftmcp.aki.sh/agent"
  token: ""
server-name: ""
```

| Opção | |
|---|---|
| `relay.url` | Para onde o servidor se conecta. Mude só se [rodar seu próprio relay](/docs/self-hosting) |
| `relay.token` | Preenchido por `/craftmcp pair`. Mantenha em segredo: ele permite conectar um servidor como se fosse seu |
| `server-name` | O nome que a IA vê. Vazio: o nome da pasta do servidor |

## Modo {#levels}

```yaml
mode: ask
max-mode: full
calls-per-minute: 60
```

| Opção | |
|---|---|
| `mode` | `read`, `ask`, `auto` ou `full`. Usado até você escolher um modo no painel, e sempre com um [relay próprio](/docs/self-hosting). Veja [Níveis e aprovações](/docs/levels#modes) |
| `max-mode` | O modo mais alto que o painel pode escolher |
| `calls-per-minute` | No máximo estas ações da IA por minuto |

Sem `mode`, o antigo `allowed-levels` ainda é lido.

## Arquivos {#files}

```yaml
files:
  allowed:
    - plugins/
    - config/
    - server.properties
    - bukkit.yml
    - spigot.yml
    - commands.yml
    - permissions.yml
    - help.yml
  denied:
    - plugins/CraftMCP/
    - plugins/.paper-remapped/
  max-size-kb: 512
```

| Opção | |
|---|---|
| `files.allowed` | Caminhos que a IA pode ler e escrever. Pastas terminam com `/`. Só arquivos de configuração (`.yml`, `.properties`, `.json`, `.toml`, ...) |
| `files.denied` | Nunca, mesmo dentro de uma pasta permitida |
| `files.max-size-kb` | Arquivos maiores não são abertos |

> Não importa o que esteja aqui, a IA nunca pode sair da pasta do servidor, seguir links nem abrir jars e mundos.

## Comandos {#commands}

```yaml
commands:
  dangerous: [op, deop, stop, restart, reload, ...]
  output-ticks: 10
```

| Opção | |
|---|---|
| `commands.dangerous` | Comandos que precisam de aprovação. Os namespaces (`minecraft:op`) também estão incluídos. `"co rollback"` significa o comando `co` com `rollback` como primeiro argumento |
| `commands.output-ticks` | Por quanto tempo a saída de um comando é coletada, em ticks (1 tick = 50 ms) |

A lista padrão no Paper: `op`, `deop`, `stop`, `restart`, `reload`, `rl`, `ban`, `ban-ip`, `pardon`, `pardon-ip`, `kick`, `whitelist`, `save-off`, `kill`, `clear`, `fill`, `clone`, `setblock`, `execute`, `lp`, `luckperms`, `pex`, `permissions`, `plugman`, `worldedit`, `we`, `mv`, `multiverse-core`, `difficulty`, `gamerule`, `transfer`, e os comandos de rollback, restauração, purge e undo do CoreProtect (`co`, `core`, `coreprotect`).

No Velocity: `shutdown`, `end`, `stop`, `velocity`, `send`, `kick`, `ban`, `tempban`, `ipban`, `unban`, `lpv`, `luckpermsvelocity`, `lp`, `luckperms`, `plugman`, `alert`, `server`.

## Aprovações e backups {#approval}

```yaml
approval:
  timeout-seconds: 90
backups:
  keep: 100
language: auto
```

| Opção | |
|---|---|
| `approval.timeout-seconds` | Quanto tempo esperar uma resposta. Sem resposta, nada é executado |
| `backups.keep` | Quantos backups de arquivos guardar em `plugins/CraftMCP/backups` |
| `language` | Idioma das mensagens: `auto` (o idioma do jogo de cada jogador), `en` ou `ja` |

## Registro de blocos {#block-log}

O CraftMCP registra quem quebra, coloca e usa blocos (baús, portas, botões, alavancas, ...) para o `block_history`. No Paper, só quando o CoreProtect não está instalado; com o CoreProtect, os registros dele são usados.

```yaml
block-log:
  enabled: true
  keep-days: 30
```

| Opção | |
|---|---|
| `block-log.enabled` | `false`: não registrar nada |
| `block-log.keep-days` | Dias que os registros são mantidos (no máximo 365). Ficam em `block-log/` na pasta do CraftMCP, um arquivo por dia |

## Backups dos mundos {#worlds}

```yaml
world-backups:
  keep: 5
  daily-at: "04:00"
  worlds: []
```

| Configuração | |
|---|---|
| `world-backups.keep` | Quantos backups guardar por mundo em `backups/worlds` |
| `world-backups.daily-at` | Faz backup todo dia neste horário do relógio do servidor, por ex. `"04:00"`. Vazio: só quando pedido |
| `world-backups.worlds` | Quais mundos o backup diário inclui. Vazio: todos |

### Armazenamento externo {#storage}

Cada backup de mundo também pode ser copiado para um armazenamento compatível com S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), para que perder o disco não signifique perder os backups.

```yaml
world-backups:
  storage:
    endpoint: "https://<account>.r2.cloudflarestorage.com"
    region: "auto"
    bucket: "minecraft-backups"
    access-key: "..."
    secret-key: "..."
```

| Configuração | |
|---|---|
| `storage.endpoint` | O endereço do armazenamento. Vazio: desligado |
| `storage.region` | A região do bucket; `auto` para R2 |
| `storage.bucket` | O bucket |
| `storage.access-key`, `storage.secret-key` | Uma chave de acesso que possa ler, gravar, listar e apagar no bucket. Em vez de `secret-key`, a variável de ambiente `CRAFTMCP_STORAGE_SECRET_KEY` também funciona |
| `storage.prefix` | Vai antes de cada nome de arquivo. Padrão: o nome do servidor e `/` |
| `storage.path-style` | `true`: `https://endpoint/bucket/file`. `false`: `https://bucket.endpoint/file` |
| `storage.keep` | Cópias mantidas por mundo no armazenamento. Padrão: o mesmo que `keep` |

Um backup que só está no armazenamento também aparece em `list_world_backups` e no painel, e `restore_world` baixa ele antes. A IA nunca pode ler `plugins/CraftMCP/`, então as chaves ficam fora do alcance dela.
