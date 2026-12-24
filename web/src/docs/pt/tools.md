# Ferramentas

As ferramentas que a IA pode usar e o nível que cada uma exige. A IA as escolhe sozinha; você nunca precisa chamá-las pelo nome. Veja [Níveis e aprovações](/docs/levels).

## Status e lag {#status}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `server_status` | Versão, TPS e tempo por tick, memória, mundos, plugins | read |
| `performance` | Tempos dos últimos 100 ticks, coleta de lixo, CPU, threads | read |
| `profile_server` | Amostra a thread do servidor por um tempo e mostra para onde vai o tempo: por plugin, por tipo de trabalho e os métodos mais pesados | read |
| `world_stats` | Entidades e entidades de bloco por tipo em cada mundo, os chunks mais cheios, configurações ligadas ao lag | read |
| `world_settings` | Regras de jogo, dificuldade, hora, clima, spawn e borda de cada mundo | read |

## Logs {#logs}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `read_logs` | Linhas recentes do log; erros e avisos com o stack trace; busca de texto | read |
| `search_logs` | Busca nos logs dos últimos dias, incluindo os arquivados `.log.gz` | read |

## Arquivos e backups {#files}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `list_files`, `read_file` | Arquivos de configuração das pastas permitidas; segredos ficam ocultos | read |
| `write_file` | Escreve um arquivo de configuração. Faz backup do antigo antes; YAML ou JSON inválido é recusado | modify |
| `list_backups`, `restore_backup` | Os backups feitos antes de cada mudança, e desfazer uma mudança | read / modify |

Quais arquivos são permitidos se define em [Configuração](/docs/config#files).

## Mundos {#worlds}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `backup_world`, `list_world_backups` | Compacta um mundo em zip com o servidor rodando. Guarda os 5 mais recentes de cada mundo, e também pode rodar todo dia ([Configuração](/docs/config#worlds)) | modify / read |
| `restore_world` | Volta um mundo para um backup, ou só uma área dele | dangerous |
| `cancel_world_restore` | Cancela uma restauração que ainda não aconteceu | modify |
| `world_rule` | Muda a hora ou o clima; ou a dificuldade, uma regra do jogo ou a borda do mundo | command / dangerous |

Um mundo em uso não pode ser trocado, então `restore_world` agenda a restauração, que acontece na próxima vez que o servidor iniciar, antes de os mundos carregarem. Depois a IA costuma agendar um reinício com aviso. Com uma área, arquivos de região inteiros (512 × 512 blocos) são restaurados e o resto do mundo fica como está. O mundo como estava fica em `backups/worlds/replaced`, então uma restauração pode ser desfeita à mão.

## Jogadores {#players}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `list_players` | Jogadores online | read |
| `player_info` | Um jogador, online ou não: último acesso, tempo de jogo, operador, whitelist, banimento, posição, vida | read |
| `access_lists` | A whitelist, os operadores e os banimentos | read |
| `player_inventory` | O que um jogador online carrega e o que tem no baú do Ender | read |
| `message_players` | Envia uma mensagem no chat para todos ou para um jogador | command |
| `give_item` | Dá um item a um jogador online | command |
| `teleport_player` | Leva um jogador online até outro jogador ou até coordenadas | command |
| `moderate_player` | Avisa, expulsa, bane (por um tempo ou para sempre) ou desbane um jogador | command (aviso) / dangerous |

## Plugins {#plugins}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `list_plugins` | Plugins instalados; de um plugin, seus detalhes, comandos e permissões | read |
| `plugin_updates` | Versões mais novas dos plugins instalados no [CraftShelf](https://shelf.aki.sh) e no Modrinth. Só os hashes dos jars são enviados, ao Modrinth | read |
| `install_plugin` | Instala ou atualiza um plugin pelo CraftShelf ou Modrinth. O download é conferido pelo hash, o jar antigo vai para `plugins/CraftMCP/old-jars` e a mudança vale na próxima reinicialização | dangerous |
| `update_craftmcp` | Atualiza o próprio CraftMCP a partir das versões no GitHub, no Paper, Velocity, Fabric e NeoForge. O jar é conferido com os SHA-256 da versão, o jar antigo vai para `old-jars` e vale no próximo reinício. Com `check`, só diz se há uma versão mais nova | dangerous (read com `check`) |

## Comandos {#commands}

| Ferramenta | O que faz | Nível |
|---|---|---|
| `run_command` | Um comando de console, com a saída | command / dangerous |
| `schedule_command` | Executa um comando mais tarde ou a cada poucos minutos, avisando os jogadores antes (por exemplo, uma reinicialização em 10 minutos) | command / dangerous |
| `list_scheduled`, `cancel_scheduled` | Os comandos agendados, e cancelar um deles | read / command |

Um comando é perigoso quando está na [lista de perigosos](/docs/config#commands). Os comandos agendados são salvos e voltam depois de uma reinicialização; um comando único cujo horário passou com o servidor desligado é descartado. Dá para agendar no máximo 20, e as repetições têm pelo menos 5 minutos de intervalo.

## Com outros plugins {#integrations}

Só aparecem quando o plugin está instalado.

| Ferramenta | Precisa de | O que faz | Nível |
|---|---|---|---|
| `block_history` | CoreProtect | Quem quebrou, colocou ou usou quais blocos, onde e quando | read |
| `permissions` | LuckPerms | Grupos e tracks, as permissões e membros de um grupo, os grupos de um jogador e se um jogador tem uma permissão | read |

Sem o CoreProtect, `block_history` lê o [registro de blocos](/docs/config#block-log) do próprio CraftMCP, então funciona em qualquer servidor, inclusive Fabric e NeoForge.

A IA também pode usar qualquer plugin pelos comandos dele (`run_command`) e pelos arquivos de configuração (`read_file`, `write_file`).

## No Fabric e no NeoForge {#mods}

As mesmas ferramentas do Paper, com mods no lugar de plugins: `list_mods`, `mod_updates` e `install_mod` (do CraftShelf ou Modrinth). Veja [Servidores Fabric e NeoForge](/docs/fabric).

## No Velocity {#velocity}

O proxy tem as mesmas ferramentas de logs, arquivos e backups, e mais:

| Ferramenta | O que faz | Nível |
|---|---|---|
| `proxy_status` | Versão, memória e jogadores do proxy; para cada servidor por trás se responde, sua versão, jogadores e latência | read |
| `list_players` | Jogadores no proxy com seu servidor, ping e versão | read |
| `player_info` | Um jogador: servidor, conexão e se tem uma permissão | read |
| `list_plugins` | Os plugins do proxy e suas dependências | read |
| `plugin_updates`, `install_plugin` | Atualizações dos plugins do proxy no CraftShelf e no Modrinth, e instalá-las | read / dangerous |
| `permissions` | Com LuckPerms no proxy | read |
| `run_command`, `schedule_command` | Comandos do proxy como `glist` e `send` | command / dangerous |
| `message_players` | Mensagens no chat para todos, para os jogadores de um servidor, ou para um jogador | command |
| `send_players` | Leva um jogador, ou todos de um servidor, para outro servidor | command / dangerous |
| `kick_player` | Desconecta um jogador do proxy | dangerous |
| `performance` | Memória, coleta de lixo, carga de CPU, threads e tempo ativo do proxy | read |
| `profile_server` | Amostra as threads de rede e de eventos do proxy e mostra o tempo gasto por cada plugin | read |
