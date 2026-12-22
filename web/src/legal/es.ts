import type { LegalText } from './types';

const es: LegalText = {
  updated: 'Última actualización: {date}',
  notice: 'Esta versión en español es una traducción ofrecida para tu comodidad. Si difiere de la versión en japonés, prevalece la versión en japonés.',
  readOriginal: 'Leer la versión en japonés',
  contact: ['Puedes contactar con el operador a través de ', '. No pongas información personal en un issue público; indica solo que quieres que te contacten.'],
  terms: {
    title: 'Términos del servicio',
    lead: 'Estos términos regulan el uso de CraftMCP (el «servicio»), que AxAce67 (el «operador») ofrece en craftmcp.aki.sh. Al usar el servicio aceptas estos términos.',
    sections: [
      { title: 'Tu cuenta', body: [
        'Inicias sesión con un código enviado a tu dirección de correo, con una llave de acceso o con tu cuenta de Discord, GitHub o Google.',
        'Eres responsable de tu cuenta. El operador no se hace responsable de lo que ocurra si otra persona la usa.',
      ] },
      { title: 'Precio y versión preliminar', body: [
        'Actualmente el servicio se ofrece de forma gratuita como versión preliminar.',
        'Las funciones y las condiciones del servicio pueden cambiar sin previo aviso. Si el servicio pasa a ser de pago, se anunciará en el sitio con antelación y nunca se te cobrará sin tu consentimiento.',
      ] },
      { title: 'Tus responsabilidades', body: [
        'Conecta solo servidores de Minecraft que tengas permiso para administrar.',
        'Tú decides lo que puede hacer la IA (los niveles de permiso) en el archivo de configuración del servidor, y eres responsable de las acciones que permitas.',
        'El servicio hace una copia de seguridad de los archivos de configuración antes de cambiarlos, pero debes mantener tus propias copias de seguridad de todo el servidor, incluidos los mundos.',
      ] },
      { title: 'Lo que no debes hacer', body: [[
        'Usar el servicio en contra de la ley',
        'Conectar servidores que no tienes permiso para administrar',
        'Atacar el servicio, acceder a él sin permiso o someterlo a una carga excesiva',
        'Hacerte pasar por otra persona',
        'Cualquier otra cosa que el operador considere que perjudica el servicio',
      ]] },
      { title: 'Clientes de IA y otros servicios', body: [
        'Los clientes de IA como Claude y ChatGPT son servicios de terceros, sujetos a sus propios términos y políticas de privacidad.',
        'El inicio de sesión con Discord, GitHub o Google y las notificaciones enviadas a Discord también están sujetos a los términos de esos servicios.',
        'El operador no garantiza que lo que una IA diga o haga sea correcto.',
      ] },
      { title: 'Aprobaciones y notificaciones', body: [
        'Los comandos peligrosos pueden aprobarse en el juego, en la consola o en el panel. Eres responsable de los resultados de lo que apruebes.',
        'No se garantiza que las notificaciones (Discord, correo) lleguen, ni que lleguen a tiempo. Un comando pendiente no se ejecuta sin respuesta, pero no dependas solo de las notificaciones para decisiones importantes.',
      ] },
      { title: 'Suspensión y eliminación', body: [
        'Si incumples estos términos, el operador puede suspender tu uso y eliminar tu cuenta sin previo aviso.',
        'Puedes eliminar tu cuenta en cualquier momento en Configuración, en el panel.',
      ] },
      { title: 'Cambios, interrupciones y cierre', body: [
        'El servicio puede interrumpirse, cambiar o cerrarse por mantenimiento, fallos u otros motivos. Si se cierra, se anunciará en el sitio con antelación siempre que sea posible.',
      ] },
      { title: 'Exención de responsabilidad', body: [
        'El servicio se ofrece tal cual, sin ninguna garantía de idoneidad para un fin, disponibilidad o ausencia de defectos.',
        'Salvo en caso de dolo o negligencia grave, el operador no es responsable de los daños causados por el uso del servicio, incluidos la pérdida de datos, la caída del servidor o las acciones realizadas por una IA.',
      ] },
      { title: 'Código abierto', body: [
        'CraftMCP es de código abierto bajo la Licencia MIT. Estos términos se aplican al servicio que el operador ofrece en craftmcp.aki.sh, no a las copias de CraftMCP que ejecutes tú mismo.',
      ] },
      { title: 'Cambios en estos términos', body: [
        'El operador puede cambiar estos términos. Los cambios entran en vigor cuando se publican en esta página, y seguir usando el servicio después significa que los aceptas. Los cambios importantes se anunciarán en el sitio.',
      ] },
      { title: 'Ley aplicable', body: [
        'Estos términos se rigen por las leyes de Japón. El tribunal de distrito con jurisdicción sobre el lugar de residencia del operador tiene jurisdicción exclusiva en primera instancia.',
      ] },
      { title: 'Contacto', body: ['GITHUB_ISSUES'] },
    ],
  },
  privacy: {
    title: 'Política de privacidad',
    lead: 'Esta página explica qué información guarda el operador, AxAce67, cuando usas CraftMCP (craftmcp.aki.sh, el «servicio»), por qué y durante cuánto tiempo.',
    sections: [
      { title: 'Qué guardamos', body: [[
        'Cuenta: tu dirección de correo, tu nombre visible y la fecha de registro',
        'Otras cuentas: si inicias sesión con Discord, GitHub o Google, o las conectas, tu ID de usuario, nombre visible, avatar y dirección de correo en ese servicio',
        'Llaves de acceso: la clave pública, su nombre y cuándo se añadió (las huellas, la cara y otros datos biométricos nunca salen de tu dispositivo ni se nos envían)',
        'Aceptación de los términos: qué versión aceptaste, cuándo y desde qué dirección IP',
        'Sesiones: una cookie de sesión, y la dirección IP y el navegador (user agent) desde los que iniciaste sesión',
        'Uso del sitio y errores: páginas vistas, sitio de procedencia, tipo de dispositivo y navegador y país (Umami, sin cookies), y el detalle y lugar de los errores del sitio y los servidores (GlitchTip). Ambos funcionan en nuestros propios servidores y no se envía nada a servicios externos',
        'Servidores conectados: nombre, software del servidor y versión, cuándo se conectó por última vez, la lista de herramientas que ofrece y su token de conexión (guardado como hash)',
        'Apps de IA: el nombre de cada cliente de IA que autorizaste, la autorización y sus tokens de acceso',
        'Actividad: cuándo, en qué servidor, qué herramienta llamó qué IA, si funcionó y cuánto tardó',
        'Configuración de notificaciones: la URL de tu webhook de Discord, de qué quieres enterarte y el idioma',
      ]] },
      { title: 'Qué no guardamos', body: [
        'Lo que pasa entre la IA y tu servidor (líneas de registro, contenido de archivos de configuración, salida de comandos, etc.) atraviesa el servicio, pero nunca se guarda ni se registra.',
        'No hay contraseñas. Inicias sesión con un código de un solo uso enviado por correo, con una llave de acceso o con otra cuenta.',
        'Lo que una IA te pide aprobar (un comando, por ejemplo) solo se mantiene en memoria mientras espera y nunca se guarda. Si tienes las notificaciones activadas, se incluye en ellas.',
      ] },
      { title: 'Para qué', body: [[
        'Para ofrecer el servicio y comprobar que eres tú quien inicia sesión',
        'Para mostrar tus servidores y tu actividad en el panel',
        'Para evitar abusos y resolver fallos',
        'Para enviarte las notificaciones que activaste (aprobaciones pendientes, servidores desconectados)',
        'Para informarte de cambios importantes, como nuevos términos o el cierre del servicio',
      ]] },
      { title: 'Durante cuánto tiempo', body: [
        'La actividad se elimina automáticamente a los 90 días.',
        'Cuando eliminas tu cuenta, se eliminan sus servidores, apps de IA y actividad. Puede que queden copias en registros operativos y copias de seguridad durante un tiempo limitado.',
      ] },
      { title: 'Cesión a terceros', body: [
        'No damos tu información a nadie sin tu consentimiento, salvo que la ley lo exija.',
        'El servicio funciona en servidores alquilados a un proveedor de alojamiento. Si inicias sesión con Discord, GitHub o Google, recibimos de ese servicio la información indicada arriba. Si activas las notificaciones de Discord, el nombre del servidor, el nombre de la app de IA y lo que pide hacer se envían a Discord a través del webhook que indicaste. Los correos de inicio de sesión y de notificación se envían desde un servidor de correo que gestiona el operador.',
        'Lo que llega a tu cliente de IA depende de lo que permitas en tu servidor. La información que llega a un cliente de IA se trata según la política de privacidad de ese proveedor.',
      ] },
      { title: 'Cookies', body: [
        'Solo usamos una cookie que mantiene tu sesión iniciada y el almacenamiento de tu navegador para recordar tu idioma. No hay anuncios. Las visitas se cuentan con Umami, que funciona en nuestro propio servidor y no usa cookies.',
      ] },
      { title: 'Seguridad', body: [
        'Todo el tráfico se cifra con HTTPS. Los tokens de conexión se guardan como hash, y el acceso administrativo a la base de datos solo se permite por vías restringidas. El plugin oculta los valores secretos, como contraseñas y tokens, antes de que nada llegue a la IA. De las llaves de acceso solo se guarda la clave pública.',
      ] },
      { title: 'Tus solicitudes', body: [
        'Puedes ver y eliminar la mayor parte de esta información en el panel. Para cualquier otra cosa, como solicitudes de acceso, rectificación o supresión, contáctanos como se indica abajo.',
      ] },
      { title: 'Cambios en esta política', body: [
        'Los cambios se publicarán en esta página, y los importantes se anunciarán en el sitio.',
      ] },
      { title: 'Contacto', body: ['GITHUB_ISSUES'] },
    ],
  },
};

export default es;
