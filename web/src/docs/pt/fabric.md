# Servidores Fabric e NeoForge

O CraftMCP também existe como mod de servidor para Fabric e para NeoForge. Ele se conecta como o plugin do Paper, oferece as mesmas ferramentas e mantém a mesma segurança: níveis, aprovações, o registro de auditoria e backups antes de cada mudança.

## Instalação {#install}

1. Você precisa de um servidor Fabric com o [Fabric API](https://modrinth.com/mod/fabric-api), ou de um servidor NeoForge, para Minecraft 1.21.1 – 26.4.1 (NeoForge: até a 26.3). O Minecraft 1.21.x precisa do Java 21 ou posterior; o 26.x precisa do Java 25.
2. Na [página de download](/download), escolha o loader e a versão do Minecraft: `CraftMCP-Fabric-<versão>+<minecraft>.jar` ou `CraftMCP-NeoForge-<versão>+<minecraft>.jar`. Coloque-o em `mods/` (com o Fabric API no Fabric) e reinicie o servidor.
3. Execute `/craftmcp pair` no console ou no jogo e abra o link exibido.

A configuração fica em `config/craftmcp/config.yml`. As opções são as mesmas do Paper ([Configuração](/docs/config)); os arquivos que a IA pode usar são `config/` e `server.properties` por padrão.

## Comandos e aprovações {#commands}

`/craftmcp` (ou `/cmcp`) é para operadores de nível 4: `status`, `pair`, `backup`, `reload`. Operadores de nível 3 ou mais podem responder às aprovações no jogo com os botões, ou com `/craftmcp approve <id>` e `/craftmcp deny <id>`. O console sempre pode responder.

## O que a IA pode fazer {#tools}

As mesmas [ferramentas](/docs/tools) do Paper, com mods no lugar de plugins:

- `list_mods`: todos os mods, ou um mod com descrição, autores, dependências, jar e arquivos de configuração.
- `mod_updates` e `install_mod`: versões novas no CraftShelf e no Modrinth para este loader e esta versão do Minecraft, e a instalação delas (o jar antigo vai para `config/craftmcp/old-jars`).
- `profile_server` mostra o tempo gasto por cada mod.
- `block_history` lê o [registro de blocos](/docs/config#block-log) do próprio CraftMCP, já que o CoreProtect não existe para mods.

## Diferenças em relação ao Paper {#differences}

- Um mundo é uma pasta com todas as dimensões, então um backup guarda o mundo inteiro. Ainda assim, uma área pode ser restaurada em uma dimensão (`dimension`, por ex. `the_nether`).
- As regras do jogo têm os nomes da versão do Minecraft: `keepInventory` antes da 1.21.11, `keep_inventory` a partir da 1.21.11.
- As ações no jogo usam os comandos vanilla, então respondem como esses comandos.
