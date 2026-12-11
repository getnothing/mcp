import type { DocsConfig } from '@getnothing/docs';

/** The English list with another language's words, item by item, in the same order. */
function translate<T extends object>(items: T[], words: Array<Partial<T>>): T[] {
  return items.map((item, index) => ({ ...item, ...words[index] }));
}

const actions = [
  { label: 'Get started', href: '/getting-started/' },
  { label: 'Tools', href: '/tools/', variant: 'secondary' as const },
];

const features = [
  {
    title: 'Eleven tools',
    description:
      'Components, themes, design tokens and icons, from search_components to generate_theme. Pick one to replay an exchange.',
    icon: 'wrench' as const,
  },
  {
    title: 'Typed inputs',
    description:
      'Each tool carries a title, a description and a zod input schema. Open Schema for the argument names, types and limits the server validates.',
    icon: 'brackets-curly' as const,
  },
  {
    title: 'Agent transcript',
    description:
      "An example question, the tool call with its real arguments, and a result shaped like the handler's JSON, trimmed where it shows …",
    icon: 'chats' as const,
  },
  {
    title: 'Read-only',
    description:
      'Every tool is annotated read-only and non-destructive: nothing is written to disk, no shell. The server speaks MCP over stdio.',
    icon: 'lock' as const,
  },
  {
    title: 'Token-lean',
    description:
      'Compact JSON, summaries first, source only on demand: get_component for button answers in under 4 KB.',
    icon: 'feather' as const,
  },
  {
    title: 'Two runtime dependencies',
    description:
      '@modelcontextprotocol/sdk and zod. Registry responses are cached in memory for the life of the process.',
    icon: 'package' as const,
  },
];

const specs = [
  { label: 'Tools', value: '11' },
  { label: 'Resources', value: '2' },
  { label: 'Options', value: '3' },
  { label: 'Runtime dependencies', value: '2' },
  { label: 'Transport', value: 'stdio' },
  { label: 'Licence', value: 'MIT' },
];

const nav = [
  { label: 'Docs', href: '/getting-started/' },
  { label: 'Tools', href: '/tools/' },
];

export default {
  project: 'mcp',
  title: 'nothing mcp',
  tagline: 'An MCP server that gives coding agents the components, tokens, themes and icons of nothing ui.',
  seo: {
    title: 'nothing mcp — nothing ui for coding agents, over MCP',
    description:
      'An MCP server for coding agents: search the nothing ui components, read their API, examples, tokens, themes and icons, and get the command that installs them.',
  },
  repo: 'getnothing/mcp',
  version: { from: 'package.json' },
  contentDir: 'docs/site',
  home: {
    install: 'npx -y @getnothing/mcp',
    actions,
    demo: 'docs/site/_demo.tsx',
    features,
    specs,
  },
  nav,
  changelog: 'CHANGELOG.md',
  locales: ['en', 'fr', 'es'],
  translations: {
    fr: {
      tagline:
        'Un serveur MCP qui donne aux agents de code les composants, les tokens, les thèmes et les icônes de nothing ui.',
      seo: {
        title: 'nothing mcp — nothing ui pour les agents de code, via MCP',
        description:
          'Un serveur MCP pour agents de code : chercher les composants de nothing ui, lire leur API, exemples, tokens, thèmes et icônes, et la commande qui les installe.',
      },
      nav: translate(nav, [{ label: 'Documentation' }, { label: 'Outils' }]),
      home: {
        actions: translate(actions, [{ label: 'Bien démarrer' }, { label: 'Outils' }]),
        features: translate(features, [
          {
            title: 'Onze outils',
            description:
              'Composants, thèmes, design tokens et icônes, de search_components à generate_theme. Choisissez-en un pour rejouer un échange.',
          },
          {
            title: 'Entrées typées',
            description:
              'Chaque outil a un titre, une description et un schéma d’entrée zod. Ouvrez Schema pour voir les noms, types et limites des arguments que le serveur valide.',
          },
          {
            title: 'Transcription d’agent',
            description:
              'Une question d’exemple, l’appel d’outil avec ses vrais arguments et un résultat de la forme du JSON du handler, abrégé là où il affiche …',
          },
          {
            title: 'Lecture seule',
            description:
              'Chaque outil est annoté en lecture seule et non destructif : rien n’est écrit sur le disque, aucun shell. Le serveur parle MCP sur stdio.',
          },
          {
            title: 'Économe en tokens',
            description:
              'JSON compact, résumés d’abord, code source seulement sur demande : get_component pour button répond en moins de 4 Ko.',
          },
          {
            title: 'Deux dépendances à l’exécution',
            description:
              '@modelcontextprotocol/sdk et zod. Les réponses du registre sont gardées en mémoire pendant toute la vie du processus.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Outils' },
          { label: 'Ressources' },
          { label: 'Options' },
          { label: 'Dépendances à l’exécution' },
          { label: 'Transport' },
          { label: 'Licence' },
        ]),
      },
    },
    es: {
      tagline:
        'Un servidor MCP que da a los agentes de programación los componentes, tokens, temas e iconos de nothing ui.',
      seo: {
        title: 'nothing mcp — nothing ui para agentes, vía MCP',
        description:
          'Un servidor MCP para agentes de programación: busca los componentes de nothing ui, lee su API, ejemplos, tokens, temas e iconos, y el comando que los instala.',
      },
      nav: translate(nav, [{ label: 'Documentación' }, { label: 'Herramientas' }]),
      home: {
        actions: translate(actions, [{ label: 'Empezar' }, { label: 'Herramientas' }]),
        features: translate(features, [
          {
            title: 'Once herramientas',
            description:
              'Componentes, temas, design tokens e iconos, de search_components a generate_theme. Elige una para reproducir un intercambio.',
          },
          {
            title: 'Entradas tipadas',
            description:
              'Cada herramienta tiene un título, una descripción y un esquema de entrada zod. Abre Schema para ver los nombres, tipos y límites de argumentos que valida el servidor.',
          },
          {
            title: 'Transcripción del agente',
            description:
              'Una pregunta de ejemplo, la llamada a la herramienta con sus argumentos reales y un resultado con la forma del JSON del handler, recortado donde muestra …',
          },
          {
            title: 'Solo lectura',
            description:
              'Cada herramienta está anotada como de solo lectura y no destructiva: no se escribe nada en disco, sin shell. El servidor habla MCP por stdio.',
          },
          {
            title: 'Pocos tokens',
            description:
              'JSON compacto, primero los resúmenes, el código fuente solo bajo demanda: get_component para button responde en menos de 4 KB.',
          },
          {
            title: 'Dos dependencias en tiempo de ejecución',
            description:
              '@modelcontextprotocol/sdk y zod. Las respuestas del registro se guardan en memoria mientras vive el proceso.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Herramientas' },
          { label: 'Recursos' },
          { label: 'Opciones' },
          { label: 'Dependencias en tiempo de ejecución' },
          { label: 'Transporte' },
          { label: 'Licencia' },
        ]),
      },
    },
  },
} satisfies DocsConfig;
