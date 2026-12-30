## 0.5.2

### Correções

- A licença do bStats foi incluída nos arquivos jar do Paper e do Velocity

## 0.5.1

### Corrigido

- Ao restaurar dois mundos com nomes de pasta parecidos, a cópia de um dos mundos originais podia sobrescrever a outra
- Após uma interrupção, o servidor podia repetir uma restauração já concluída ou reiniciar sem um dos mundos
- Quando um número de aprovação era reutilizado, a nova solicitação podia expirar no fim do prazo da anterior

## 0.5.0

### Adicionado

- O Fabric funciona em todas as versões do Minecraft da 1.21.1 à 26.4.1, e o NeoForge da 1.21.1 à 26.3. São novas as versões da 1.21.2 à 1.21.10, a 26.1 e a 26.1.1, e no Fabric a 26.4 e a 26.4.1

## 0.4.9

### Corrigido

- Um backup do mundo podia incluir um arquivo que o servidor ainda estava gravando, e esse arquivo não podia ser lido depois da restauração

## 0.4.8

### Adicionado

- `plugin_updates` e `install_plugin` também procuram e instalam plugins do CraftShelf (shelf.aki.sh). No Fabric e no NeoForge, são `mod_updates` e `install_mod`

### Alterado

- O que está no CraftShelf e no Modrinth vem do CraftShelf

### Corrigido

- `/craftmcp reload` com um erro no `config.yml` cortava a conexão
- No Paper, `/craftmcp pair` com um erro no `config.yml` sobrescrevia o arquivo
- No Fabric e no NeoForge, um erro no `config.yml` podia impedir o servidor de iniciar

## 0.4.7

### Alterado

- Novo visual do chat: uma marca mostra se algo funcionou, `/craftmcp status` e a ajuda estão mais fáceis de ler, e dá para clicar nos comandos
- A ajuda no Velocity não mostra mais `backup`, que só existe nos servidores

## 0.4.6

### Alterado

- Alterar `spigot.yml` e `config/paper-global.yml` agora precisa de aprovação
- Os pedidos mostram tudo o que a IA pediu e sempre o arquivo ou plugin real. Um banimento de duração pouco clara é recusado
- Servidores novos também perguntam antes de `worldborder set`, `fillbiome`, `place`, `damage` e alguns outros. Nos existentes, adicione-os a `commands.dangerous` no `config.yml`
- Um `max-mode` desconhecido agora equivale a `mode`, e não a `full`

### Corrigido

- A IA podia aprovar os próprios pedidos lendo o número no log do servidor. Atualize se você usa o modo Automático
- `return run`, os aliases do `commands.yml` e outros nomes de um comando escapavam da verificação que pede sua aprovação. Mensagens que executam um comando ao clicar e blocos de comando também pedem
- Quando a conexão caía sem aviso, o plugin não percebia. Agora ele reconecta em cerca de dois minutos. Dois servidores com o mesmo token (uma pasta copiada) não ficam mais se derrubando
- `read_logs` não conseguia ler um log com caracteres quebrados, e a busca mostrava erros sem relação
- Alguns aplicativos de IA apareciam como "unknown client"

## 0.4.5

### Adicionado

- As versões para Paper e Velocity enviam estatísticas de uso anônimas ao bStats. Para desativar, use `plugins/bStats/config.yml` (no Velocity, `config.txt`)

### Corrigido

- Algumas formas de escrever um comando de console escapavam da verificação que pede sua aprovação ou recusa o comando. Os comandos agendados passam pela mesma verificação e não são executados no modo Só olhar
- Algumas senhas, tokens e endereços de webhook dos arquivos de configuração não eram escondidos da IA
- O backup de um mundo agora avisa quando não conseguiu ler algum arquivo, e a limpeza de backups antigos apaga só os criados pelo CraftMCP
- Se a restauração de uma área falhar no meio, o mundo volta a ser como era. Chunks grandes guardados em arquivos próprios também são restaurados
- Uma conexão defeituosa podia parar o relay para todos. Se você usa seu próprio relay, atualize-o

## 0.4.4

Backups feitos na 26.1 ou posterior antes desta versão contêm só o Overworld. Faça um novo backup depois de atualizar.

### Corrigido

- No Paper 26.1 e posteriores, os backups do mundo guardavam só o terreno do Overworld. Desde a 26.1, o Nether, o End, o `level.dat` e os dados dos jogadores ficam dentro da pasta do mundo e eram deixados de fora, então a restauração não os trazia de volta. Agora a pasta inteira do mundo é copiada e restaurada de uma vez, e a restauração de uma área indica a dimensão (ex.: `world_nether`)

## 0.4.3

O relay não executa mais `update_craftmcp` da 0.4.1 e 0.4.2. Troque esses jars à mão uma vez; a partir da 0.4.3 o botão de atualizar funciona.

### Corrigido

- No Paper e no Velocity, `update_craftmcp` (o botão de atualizar do painel) movia o jar antigo e falhava antes de colocar o novo, deixando o servidor sem CraftMCP. `install_plugin` podia perder o jar de um plugin do mesmo jeito ao atualizá-lo. Agora a troca de jar é tudo ou nada: se algo falhar, o jar antigo volta ao lugar

## 0.4.2

O Acesso total pode ser escolhido direto no painel.

### Alterado

- `max-mode` agora é `full` por padrão. Escolher Acesso total pede uma confirmação e que você prove de novo que é você, com uma chave de acesso ou um código por e-mail
- Ativar o Acesso total envia um e-mail ao endereço da sua conta, independentemente das outras opções de notificação
- Servidores existentes têm `max-mode: auto` no `config.yml`. Para escolher Acesso total no painel, mude para `full` e execute `/craftmcp reload`
- O painel mostra na hora, sem recarregar, servidores ficando online ou offline, mudanças de modo e aprovações. Tempos como "há 5 segundos" continuam sendo atualizados

## 0.4.1

Atualize o CraftMCP pelo painel ou pedindo à IA.

### Adicionado

- Nova ferramenta `update_craftmcp`: o CraftMCP se atualiza a partir das versões no GitHub, no Paper, Velocity, Fabric e NeoForge. Escolhe o jar do servidor (e, nos mods, a versão do Minecraft), confere com os SHA-256 da versão e move o jar antigo para `old-jars`. Precisa de aprovação como instalar um plugin e vale no próximo reinício
- O painel avisa quando sai um CraftMCP mais novo, na lista de servidores e na página do servidor, com um botão para atualizar

## 0.4.0

Escolha no painel, para cada servidor, com quanta liberdade a IA age.

### Adicionado

- Quatro modos: Só olhar, Perguntar antes, Automático e Acesso total. Perguntar antes, o padrão, deixa a IA editar arquivos de configuração sozinha e espera sua aprovação antes de comandos de console e ações perigosas. Automático só espera nas ações perigosas. Acesso total não pergunta nada
- Escolha o modo na página do servidor no painel. Vale na hora, sem reiniciar nem editar arquivos
- O painel pode escolher até `max-mode` no `config.yml` do servidor, `auto` por padrão. O Acesso total exige aumentá-lo no próprio servidor, então quem tomar sua conta do CraftMCP não consegue dar carta branca à IA

### Alterado

- `allowed-levels` foi trocado por `mode`. Configurações antigas continuam funcionando: `[read]` vira Só olhar, `[read, modify]` Perguntar antes, e uma lista com `command` Automático
- Opções como `force-key-authentication = true` ou uma chave que indica um arquivo não são mais escondidas da IA como segredos. Palavras como `author` também não contam mais como segredos
- O painel ficou mais fácil de navegar. A página de um servidor foi dividida em abas (Visão geral, Mundos, Atividade, Ferramentas, Configurações). O que a IA está fazendo agora foi para Atividade, e o histórico de lá, a aba Atividade do servidor e os números da lista de servidores se atualizam sem recarregar. A URL do servidor MCP fica em Apps de IA, e na lista de servidores só até você conectar um app de IA

## 0.3.2

Veja o que uma alteração de arquivo faz antes de aprová-la.

### Adicionado

- Quando a IA quer alterar um arquivo de configuração que precisa de aprovação, a página Aprovações do painel mostra as linhas que mudam (um diff): removidas em vermelho e adicionadas em verde. Senhas e outros valores secretos continuam ocultos, como para a IA
- No jogo e no console, o pedido mostra o arquivo e quantas linhas mudam, por exemplo `write_file server.properties (+2 -2 lines)`

## 0.3.1

Correções de segurança. Atualize assim que puder.

### Alterado

- Alterar os arquivos que decidem permissões e acesso agora precisa do nível `dangerous` e da aprovação de um admin toda vez, mesmo com `modify` permitido: `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml` e as pastas de LuckPerms, Essentials, GroupManager, Geyser, Floodgate e plugins parecidos. Antes a IA podia alterá-los só com `modify`, por exemplo para deixar qualquer um usar `op`
- `op`, `deop`, `stop`, `execute`, `function`, `schedule`, `sudo`, `lp`, `lpv`, `lpb`, `shutdown`, `end`, `velocity reload` e alguns outros sempre precisam de aprovação, mesmo que `commands.dangerous` de um `config.yml` antigo não os inclua
- Pedidos de aprovação de alterações em arquivos mostram o caminho e o tamanho em vez do arquivo inteiro

### Corrigido

- Não é mais possível gravar um arquivo em pastas que ainda não existem através de um link simbólico que leva para fora da pasta do servidor

## 0.3.0

As mesmas ferramentas em todo lugar.

### Adicionado

- Suporte a NeoForge: um mod só para o servidor, como o de Fabric
- Fabric e NeoForge agora funcionam no Minecraft 1.21.1, 1.21.11, 26.1.2, 26.2 e 26.3, com um jar por versão (`CraftMCP-Fabric-0.3.0+1.21.1.jar`, ...). A página de download pergunta a versão do Minecraft
- Os mods têm as mesmas ferramentas que o Paper: `world_stats`, `world_settings`, `profile_server` (tempo por mod), `player_info`, `player_inventory`, `block_history`, `list_mods` com detalhes, `mod_updates` e `install_mod` pelo Modrinth, banimentos que terminam depois de alguns minutos e restauração de áreas em uma dimensão (`dimension`)
- `block_history` funciona sem CoreProtect: o CraftMCP mantém seu próprio registro de blocos (quem quebrou, colocou ou usou quais blocos), um arquivo por dia por 30 dias por padrão (`block-log` no `config.yml`). Com o CoreProtect instalado, ele é usado como antes
- Velocity: `performance` (memória, coleta de lixo, CPU e threads do proxy) e `profile_server` (tempo por plugin nas threads de rede e de eventos do proxy)
- `/download/fabric/<minecraft>` e `/download/neoforge/<minecraft>` levam ao jar mais recente de uma versão do Minecraft

## 0.2.0

Mundos e o jogo.

### Adicionado

- `restore_world`: volta um mundo a partir de um backup, ou só uma área dele (arquivos de região inteiros). A restauração é agendada com o servidor rodando e feita na próxima inicialização, antes de os mundos carregarem; o mundo anterior fica em `backups/worlds/replaced`. Precisa de aprovação. `cancel_world_restore` cancela uma restauração agendada
- Backups diários de mundos: `world-backups.daily-at` no `config.yml` (por exemplo `"04:00"`), com `world-backups.keep` e `world-backups.worlds`. `/craftmcp backup [world]` faz um backup agora
- Novas ferramentas para o jogo: `message_players`, `give_item`, `teleport_player`, `moderate_player` (avisar, expulsar, banir por um tempo ou para sempre, desbanir) e `world_rule` (hora, clima, dificuldade, regras do jogo e borda do mundo). Expulsões, banimentos, dificuldade, regras do jogo e a borda precisam de aprovação
- `/craftmcp status` mostra uma restauração de mundo agendada
- Velocity: `message_players` (todos, um servidor backend ou um jogador), `send_players` (um jogador, ou todos de um servidor; precisa de aprovação) e `kick_player`
- Suporte a Fabric: um mod de servidor para Minecraft 26.3 (com Fabric API, Java 25). Status, desempenho, jogadores, mods, listas de acesso, console e comandos agendados, ações no jogo, backups e restaurações de mundos (mundos inteiros), cópias no S3, arquivos e logs, com os mesmos níveis, aprovações e log de auditoria. `/craftmcp` no jogo e no console
- Suporte a Folia: o plugin Paper também roda no Folia. O que envolve um jogador é executado na região dele, `performance` mostra o TPS de cada região e `profile_server` amostra as threads de região. O Folia não consegue salvar um mundo sob demanda, então um backup lá contém o último salvamento automático
- Backups de mundos também podem ser copiados para armazenamento compatível com S3 (AWS S3, Cloudflare R2, Backblaze B2, Wasabi, MinIO, ...), com sua própria quantidade mantida; `restore_world` lista e baixa backups que estão só no armazenamento
- Painel: uma visão ao vivo das chamadas de ferramentas da IA enquanto rodam (visão geral e cada servidor), e backups de mundos na página de cada servidor: fazer backup agora, voltar um mundo (com aprovação ali mesmo ou no jogo), cancelar uma restauração agendada

### Alterado

- Comandos agendados são salvos e voltam depois de reiniciar. Um comando único cujo horário passou com o servidor desligado é descartado; um repetido passa para o próximo horário
- A IA nunca pode ler `plugins/CraftMCP/`, mesmo que a lista de bloqueio da configuração seja alterada
- O nível base de `world_rule`, `moderate_player` e `send_players` agora é command, então um servidor que permite comandos mas não ações perigosas ainda pode usar as partes inofensivas

### Corrigido

- No Velocity, `list_players` não conseguia filtrar por servidor, porque o relay usa o argumento `server` para escolher o servidor Minecraft. O filtro agora se chama `backend`

## 0.1.0

A primeira versão.

### Adicionado

- Plugins para Paper, Purpur (1.20.6 – 26.x) e Velocity (3.4+) que conectam seu servidor ao CraftMCP, sem abrir portas
- Ferramentas para a IA: status e logs do servidor, um profiler de pilha para lag, jogadores e seus inventários, configurações do mundo, arquivos de configuração (com backup antes de cada mudança), comandos de console e comandos agendados com contagem regressiva
- Plugins: procurar atualizações no Modrinth e instalá-las, com aprovação
- Com CoreProtect: quem mudou um bloco. Com LuckPerms: grupos e permissões
- Backups de mundos em arquivos zip
- Quatro níveis (read, modify, command, dangerous), definidos em `plugins/CraftMCP/config.yml`. Comandos perigosos esperam aprovação no jogo, no console ou no painel
