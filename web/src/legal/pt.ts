import type { LegalText } from './types';

const pt: LegalText = {
  updated: 'Última atualização: {date}',
  notice: 'Esta versão em português é uma tradução fornecida por conveniência. Se houver diferença em relação à versão em japonês, prevalece a versão em japonês.',
  readOriginal: 'Ler a versão em japonês',
  contact: ['Entre em contato com o operador pelo ', '. Não coloque informações pessoais em uma issue pública; diga apenas que gostaria de ser contatado.'],
  terms: {
    title: 'Termos de Serviço',
    lead: 'Estes termos regem o uso do CraftMCP (o “serviço”), oferecido em craftmcp.aki.sh por AxAce67 (o “operador”). Ao usar o serviço, você concorda com estes termos.',
    sections: [
      { title: 'Sua conta', body: [
        'Você entra com um código enviado ao seu endereço de e-mail, uma chave de acesso ou sua conta do Discord, GitHub ou Google.',
        'Você é responsável pela sua conta. O operador não se responsabiliza pelo que acontecer quando outra pessoa a usar.',
      ] },
      { title: 'Preço e prévia', body: [
        'No momento, o serviço é oferecido gratuitamente como prévia.',
        'Os recursos e as condições do serviço podem mudar sem aviso. Se o serviço passar a ser pago, isso será anunciado no site com antecedência, e você nunca será cobrado sem concordar.',
      ] },
      { title: 'Suas responsabilidades', body: [
        'Conecte apenas servidores de Minecraft que você tem permissão para administrar.',
        'Você decide o que a IA pode fazer (os níveis de permissão) no arquivo de configuração do servidor e é responsável pelas ações que permitir.',
        'O serviço faz backup dos arquivos de configuração antes de alterá-los, mas você deve manter seus próprios backups do servidor inteiro, incluindo os mundos.',
      ] },
      { title: 'O que você não pode fazer', body: [[
        'Usar o serviço contra a lei',
        'Conectar servidores que você não tem permissão para administrar',
        'Atacar o serviço, acessá-lo sem permissão ou sobrecarregá-lo',
        'Fingir ser outra pessoa',
        'Qualquer outra coisa que o operador considere prejudicial ao serviço',
      ]] },
      { title: 'Clientes de IA e outros serviços', body: [
        'Clientes de IA como Claude e ChatGPT são serviços de terceiros, sujeitos aos próprios termos e políticas de privacidade.',
        'Entrar com Discord, GitHub ou Google e as notificações enviadas ao Discord também estão sujeitos aos termos desses serviços.',
        'O operador não garante que o que uma IA diz ou faz esteja correto.',
      ] },
      { title: 'Aprovações e notificações', body: [
        'Comandos perigosos podem ser aprovados no jogo, no console ou no painel. Você é responsável pelos resultados do que aprovar.',
        'Não há garantia de que as notificações (Discord, e-mail) cheguem, nem de que cheguem a tempo. Um comando pendente não é executado sem resposta, mas não dependa só das notificações para decisões importantes.',
      ] },
      { title: 'Suspensão e exclusão', body: [
        'Se você violar estes termos, o operador pode suspender seu uso e excluir sua conta sem aviso.',
        'Você pode excluir sua conta a qualquer momento em Configurações, no painel.',
      ] },
      { title: 'Mudanças, interrupções e encerramento', body: [
        'O serviço pode ser interrompido, alterado ou encerrado por manutenção, falhas ou outros motivos. Um encerramento será anunciado no site com antecedência sempre que possível.',
      ] },
      { title: 'Isenção de responsabilidade', body: [
        'O serviço é fornecido no estado em que se encontra, sem qualquer garantia de adequação a uma finalidade, disponibilidade ou ausência de defeitos.',
        'Exceto em casos de dolo ou culpa grave, o operador não se responsabiliza por danos causados pelo uso do serviço, incluindo perda de dados, indisponibilidade do servidor ou ações executadas por uma IA.',
      ] },
      { title: 'Código aberto', body: [
        'O CraftMCP é de código aberto sob a Licença MIT. Estes termos se aplicam ao serviço que o operador mantém em craftmcp.aki.sh, e não a cópias do CraftMCP que você mesmo executa.',
      ] },
      { title: 'Mudanças nestes termos', body: [
        'O operador pode alterar estes termos. As mudanças passam a valer quando publicadas nesta página, e continuar usando o serviço depois disso significa que você as aceita. Mudanças importantes serão anunciadas no site.',
      ] },
      { title: 'Lei aplicável', body: [
        'Estes termos são regidos pelas leis do Japão. O tribunal distrital com jurisdição sobre o local de residência do operador tem jurisdição exclusiva em primeira instância.',
      ] },
      { title: 'Contato', body: ['GITHUB_ISSUES'] },
    ],
  },
  privacy: {
    title: 'Política de Privacidade',
    lead: 'Esta página explica quais informações o operador, AxAce67, guarda quando você usa o CraftMCP (craftmcp.aki.sh, o “serviço”), por quê e por quanto tempo.',
    sections: [
      { title: 'O que guardamos', body: [[
        'Conta: seu endereço de e-mail, nome de exibição e quando você se cadastrou',
        'Outras contas: se você entrar com Discord, GitHub ou Google, ou conectá-los, seu ID de usuário, nome de exibição, avatar e endereço de e-mail nesse serviço',
        'Chaves de acesso: a chave pública, o nome e quando foi adicionada (digitais, rosto e outros dados biométricos nunca saem do seu dispositivo nem são enviados a nós)',
        'Aceite dos termos: qual versão você aceitou, quando e de qual endereço IP',
        'Sessões: um cookie de sessão, e o endereço IP e o navegador (user agent) usados para entrar',
        'Uso do site e erros: páginas vistas, site de origem, tipo de dispositivo e navegador e país (Umami, sem cookies), e o detalhe e o local dos erros do site e dos servidores (GlitchTip). Ambos funcionam em nossos próprios servidores e nada é enviado a serviços externos',
        'Servidores conectados: nome, software do servidor e versão, quando se conectou pela última vez, a lista de ferramentas que oferece e o token de conexão (guardado como hash)',
        'Apps de IA: o nome de cada cliente de IA que você autorizou, a autorização e os tokens de acesso',
        'Atividade: quando, em qual servidor, qual ferramenta foi chamada por qual IA, se funcionou e quanto tempo levou',
        'Configurações de notificação: a URL do seu webhook do Discord, sobre o que ser avisado e o idioma',
      ]] },
      { title: 'O que não guardamos', body: [
        'O que passa entre a IA e o seu servidor (linhas de log, conteúdo de arquivos de configuração, saída de comandos etc.) atravessa o serviço, mas nunca é guardado nem registrado.',
        'Não há senhas. Você entra com um código de uso único enviado por e-mail, uma chave de acesso ou outra conta.',
        'O que uma IA pede para você aprovar (um comando, por exemplo) só fica na memória enquanto aguarda e nunca é guardado. Se as notificações estiverem ativadas, isso aparece nelas.',
      ] },
      { title: 'Por quê', body: [[
        'Para fornecer o serviço e confirmar que é você quem está entrando',
        'Para mostrar seus servidores e sua atividade no painel',
        'Para evitar abusos e lidar com falhas',
        'Para enviar as notificações que você ativou (aprovações pendentes, servidores offline)',
        'Para avisar você sobre mudanças importantes, como novos termos ou o encerramento do serviço',
      ]] },
      { title: 'Por quanto tempo', body: [
        'A atividade é excluída automaticamente após 90 dias.',
        'Quando você exclui sua conta, os servidores, apps de IA e a atividade dela são excluídos. Cópias podem permanecer em logs operacionais e backups por um tempo limitado.',
      ] },
      { title: 'Compartilhamento', body: [
        'Não fornecemos suas informações a ninguém sem o seu consentimento, a menos que a lei exija.',
        'O serviço roda em servidores alugados de um provedor de hospedagem. Se você entrar com Discord, GitHub ou Google, recebemos desse serviço as informações acima. Se você ativar as notificações do Discord, o nome do servidor, o nome do app de IA e o que ele pede para fazer são enviados ao Discord pelo webhook que você informou. Os e-mails de acesso e de notificação são enviados de um servidor de e-mail administrado pelo operador.',
        'O que chega ao seu cliente de IA depende do que você permite no seu servidor. As informações que chegam a um cliente de IA são tratadas conforme a política de privacidade desse provedor.',
      ] },
      { title: 'Cookies', body: [
        'Usamos apenas um cookie que mantém você conectado e o armazenamento do seu navegador para lembrar seu idioma. Não há anúncios. As visitas são contadas com o Umami, que funciona em nosso próprio servidor e não usa cookies.',
      ] },
      { title: 'Segurança', body: [
        'Todo o tráfego é criptografado com HTTPS. Os tokens de conexão são guardados como hash, e o acesso administrativo ao banco de dados só é permitido por caminhos restritos. O plugin oculta valores secretos, como senhas e tokens, antes que qualquer coisa chegue à IA. Das chaves de acesso, só a chave pública é guardada.',
      ] },
      { title: 'Suas solicitações', body: [
        'Você pode ver e excluir a maior parte dessas informações no painel. Para qualquer outra coisa, como solicitações de acesso, correção ou exclusão, entre em contato conforme abaixo.',
      ] },
      { title: 'Mudanças nesta política', body: [
        'As mudanças serão publicadas nesta página, e as importantes, anunciadas no site.',
      ] },
      { title: 'Contato', body: ['GITHUB_ISSUES'] },
    ],
  },
};

export default pt;
