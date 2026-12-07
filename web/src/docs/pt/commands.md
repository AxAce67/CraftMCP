# Comandos e permissões

## Comandos {#commands}

`/craftmcp` (ou `/cmcp`) funciona no console e no jogo.

| Comando | O que faz | Permissão |
|---|---|---|
| `/craftmcp status` | Se o servidor está conectado, o nome do servidor, o relay e os níveis permitidos | `craftmcp.admin` |
| `/craftmcp pair` | Mostra um código e um link para conectar o servidor à sua conta | `craftmcp.admin` |
| `/craftmcp approve <número>` | Aprova uma ação pendente | `craftmcp.approve` |
| `/craftmcp deny <número>` | Recusa uma ação pendente | `craftmcp.approve` |
| `/craftmcp backup [mundo]` | Faz backup dos mundos agora (ou de um) | `craftmcp.admin` |
| `/craftmcp reload` | Lê o `config.yml` de novo e reconecta | `craftmcp.admin` |

`/craftmcp` sozinho é o mesmo que `/craftmcp status`.

## Permissões {#permissions}

| Permissão | | Padrão |
|---|---|---|
| `craftmcp.admin` | Status, conexão e recarga. Inclui `craftmcp.approve` | operadores |
| `craftmcp.approve` | É consultado sobre ações perigosas e pode responder | operadores |

No Velocity não há operadores: dê estas permissões com um plugin como o LuckPerms. O console sempre pode usar todos os comandos.

## Arquivos {#files}

| Caminho | |
|---|---|
| `plugins/CraftMCP/config.yml` | A [configuração](/docs/config) |
| `plugins/CraftMCP/audit.log` | Cada chamada da IA: hora, app, ferramenta, argumentos, resultado |
| `plugins/CraftMCP/backups/` | Os arquivos de configuração como estavam antes de cada mudança |
| `plugins/CraftMCP/old-jars/` | Jars de plugins substituídos por `install_plugin` |
| `backups/worlds/` | Backups de mundos feitos por `backup_world` |
