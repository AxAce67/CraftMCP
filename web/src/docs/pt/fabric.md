# Servidores Fabric

O CraftMCP também existe como mod de servidor para Fabric. Ele se conecta como o plugin do Paper e mantém a mesma segurança: níveis, aprovações, o registro de ações e backups antes de cada mudança.

## Instalação {#install}

1. Você precisa de um servidor Fabric para Minecraft 26.3, do [Fabric API](https://modrinth.com/mod/fabric-api) e do Java 25.
2. Coloque `CraftMCP-Fabric-<versão>.jar` e o Fabric API em `mods/` e reinicie o servidor.
3. Rode `/craftmcp pair` no console ou no jogo e abra o link mostrado.

A configuração fica em `config/craftmcp/config.yml`. As opções são as mesmas do Paper ([Configuração](/docs/config)); por padrão, a IA pode usar `config/` e `server.properties`.

## Comandos e aprovações {#commands}

`/craftmcp` (ou `/cmcp`) é para operadores de nível 4: `status`, `pair`, `backup`, `reload`. Operadores de nível 3 ou mais podem responder às aprovações no jogo com os botões, ou com `/craftmcp approve <id>` e `/craftmcp deny <id>`. O console sempre pode responder.

## O que a IA pode fazer {#tools}

- `server_status`, `performance`, `list_players`, `list_mods`, `access_lists`
- `run_command` e `schedule_command`, com os mesmos comandos perigosos do Paper
- `message_players`, `give_item`, `teleport_player`, `moderate_player`, `world_rule`
- Backups dos mundos: `backup_world`, `list_world_backups`, `restore_world`, `cancel_world_restore`, e cópias em armazenamento compatível com S3
- Logs, arquivos de configuração e seus backups, e `permissions` com o LuckPerms instalado

## Diferenças do Paper {#differences}

- Um mundo Fabric é uma única pasta com todas as dimensões, então o backup tem o mundo inteiro e só dá para restaurar o mundo inteiro (não uma área).
- Banimentos são permanentes; no Fabric, `moderate_player` não tem prazo.
- Não há ferramentas de plugins (`list_plugins`, `install_plugin`), e ainda não há `world_stats`, `profile_server`, `player_info`, `player_inventory` nem `block_history`.
- As ações no jogo usam os comandos vanilla, então respondem como esses comandos.
