# Primeiros passos

O CraftMCP conecta seu servidor Paper, Purpur, Folia, Velocity, Fabric ou NeoForge a assistentes de IA como Claude e ChatGPT. A configuração leva uns cinco minutos.

> Você precisa de Paper, Purpur ou Folia 1.20.6 – 26.x, ou Velocity 3.4 ou posterior, e Java 21 ou posterior (o Velocity 4.x precisa do Java 25).

## 1. Instale o plugin {#install}

Baixe o jar na [página de downloads](/download), coloque-o na pasta `plugins/` do servidor e reinicie o servidor.

- Paper, Purpur e Folia: `CraftMCP-Paper-<versão>.jar`
- Velocity: `CraftMCP-Velocity-<versão>.jar` (veja [Redes com Velocity](/docs/velocity))
- Fabric e NeoForge: `CraftMCP-Fabric-<versão>+<minecraft>.jar` ou `CraftMCP-NeoForge-<versão>+<minecraft>.jar` para a sua versão do Minecraft (1.21.1 – 26.4.1; NeoForge: até a 26.3), em `mods/` (veja [Servidores Fabric e NeoForge](/docs/fabric))

Na primeira inicialização, o CraftMCP cria `plugins/CraftMCP/config.yml`. Por enquanto não é preciso mudar nada.

## 2. Conecte o servidor {#pair}

Execute isto no console, ou no jogo como operador:

```
/craftmcp pair
```

Aparecem um código e um link. Abra o link, entre (com um código por e-mail, uma passkey, Discord, GitHub ou Google) e confirme. O servidor fica conectado à sua conta. O código vale por 10 minutos.

Confira a conexão com `/craftmcp status`.

> O servidor se conecta para fora com o CraftMCP, então você não precisa abrir nenhuma porta.

## 3. Adicione o CraftMCP à sua IA {#connect}

Adicione esta URL ao seu cliente de IA como servidor MCP remoto. Na primeira vez, o cliente abre o navegador para você entrar e escolher quais servidores ele pode usar.

:::clients

Outros clientes: adicione a URL acima como servidor MCP remoto (HTTP).

## 4. Peça algo {#ask}

Fale com a IA do seu jeito. Ela escolhe as ferramentas de que precisa.

- "O servidor está lento desde hoje de manhã. Descubra por quê."
- "Quais plugins têm atualizações? Atualize e reinicie hoje às 4 da manhã."
- "Quem quebrou os blocos perto do spawn ontem?" (com CoreProtect)
- "Coloque a distância de renderização em 8 e me mostre a mudança."
- "Faça backup do mundo e me diga o tamanho."

Os servidores começam no modo Perguntar antes: a IA pode observar e editar arquivos de configuração, com backup antes, e comandos e ações perigosas esperam sua aprovação. Mude o modo no painel; veja [Níveis e aprovações](/docs/levels).
