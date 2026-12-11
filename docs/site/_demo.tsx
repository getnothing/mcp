// The home's live demo: pick a tool and watch an agent call it. Names, titles, descriptions and input schemas are the
// server's own (tools/list of @getnothing/mcp 0.1.0). Questions are examples; results were captured from the real
// handlers against the published registry, then trimmed where they show `…`. The UI labels them as examples.
// The UI and the example questions speak the page's language; what the server sends (titles, descriptions, schemas,
// calls and results) stays in English, as the server writes it.
import { useI18n } from '@getnothing/docs';
import { ArrowCounterClockwiseIcon } from '@getnothing/icons';
import {
  Badge,
  Button,
  IconButton,
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@getnothing/ui';
import { useEffect, useRef, useState } from 'react';

import './_demo.css';

const en = {
  tool: 'Tool',
  schema: 'Schema',
  input: 'Input',
  noArguments: 'No arguments.',
  required: 'required',
  optional: 'optional',
  replay: 'Replay',
  exchange: 'example exchange',
  runAgain: 'Run again',
  agent: 'Agent',
  toolCall: 'Tool call',
  result: 'Result',
  example: 'Example',
  waiting: (tool: string) => `waiting for ${tool}…`,
  readOnly: 'Read-only',
  yes: 'yes',
  transport: 'Transport',
  /** An example question from the agent, per tool. */
  questions: {
    search_components: 'Does nothing ui have a modal I can use?',
    get_component: 'What props does Button take?',
    get_component_examples: 'Show me how Button is used.',
    get_component_source: "What does button's index.ts export?",
    get_component_dependencies: 'What comes with button if I install it?',
    list_themes: 'Which themes ship with nothing ui?',
    get_theme: 'Give me the editorial theme as CSS.',
    get_design_tokens: 'Which radius tokens can I use?',
    search_icons: 'Find me an arrow icon.',
    get_icon: 'How do I import arrow-right?',
    generate_theme: 'Make a theme from our brand blue, #0a84ff.',
  },
};
type Copy = typeof en;
const fr: Copy = {
  tool: 'Outil',
  schema: 'Schéma',
  input: 'Entrée',
  noArguments: 'Aucun argument.',
  required: 'obligatoire',
  optional: 'facultatif',
  replay: 'Enregistrement',
  exchange: 'échange d’exemple',
  runAgain: 'Relancer',
  agent: 'Agent',
  toolCall: 'Appel d’outil',
  result: 'Résultat',
  example: 'Exemple',
  waiting: (tool) => `en attente de ${tool}…`,
  readOnly: 'Lecture seule',
  yes: 'oui',
  transport: 'Transport',
  questions: {
    search_components: 'nothing ui propose-t-il une modale que je peux utiliser ?',
    get_component: 'Quelles props accepte Button ?',
    get_component_examples: 'Montrez-moi comment utiliser Button.',
    get_component_source: 'Qu’exporte le fichier index.ts de button ?',
    get_component_dependencies: 'Qu’est-ce qui s’installe avec button ?',
    list_themes: 'Quels thèmes sont fournis avec nothing ui ?',
    get_theme: 'Donnez-moi le thème editorial en CSS.',
    get_design_tokens: 'Quels tokens d’arrondi puis-je utiliser ?',
    search_icons: 'Trouvez-moi une icône de flèche.',
    get_icon: 'Comment importer arrow-right ?',
    generate_theme: 'Créez un thème à partir du bleu de notre marque, #0a84ff.',
  },
};
const es: Copy = {
  tool: 'Herramienta',
  schema: 'Esquema',
  input: 'Entrada',
  noArguments: 'Sin argumentos.',
  required: 'obligatorio',
  optional: 'opcional',
  replay: 'Grabación',
  exchange: 'intercambio de ejemplo',
  runAgain: 'Volver a ejecutar',
  agent: 'Agente',
  toolCall: 'Llamada a herramienta',
  result: 'Resultado',
  example: 'Ejemplo',
  waiting: (tool) => `esperando a ${tool}…`,
  readOnly: 'Solo lectura',
  yes: 'sí',
  transport: 'Transporte',
  questions: {
    search_components: '¿nothing ui tiene un modal que pueda usar?',
    get_component: '¿Qué props acepta Button?',
    get_component_examples: 'Muéstrame cómo se usa Button.',
    get_component_source: '¿Qué exporta el index.ts de button?',
    get_component_dependencies: '¿Qué se instala junto con button?',
    list_themes: '¿Qué temas incluye nothing ui?',
    get_theme: 'Dame el tema editorial en CSS.',
    get_design_tokens: '¿Qué tokens de redondeo puedo usar?',
    search_icons: 'Búscame un icono de flecha.',
    get_icon: '¿Cómo importo arrow-right?',
    generate_theme: 'Crea un tema a partir del azul de nuestra marca, #0a84ff.',
  },
};
const COPY = { en, fr, es };
type ToolName = keyof Copy['questions'];

interface Input {
  name: string;
  type: string;
  required?: boolean;
  description: string;
}

interface Tool {
  name: ToolName;
  title: string;
  description: string;
  inputs: Input[];
  /** The arguments the agent sends for the example question (`Copy['questions']`) and what the tool answers. */
  args: Record<string, unknown>;
  result: string;
}

const COLOUR = "'#rgb' | '#rrggbb' | { light, dark }";

const TOOLS: Tool[] = [
  {
    name: 'search_components',
    title: 'Search components',
    description:
      'Find nothing ui components by free text (name, purpose, category). Returns slug, category and a one-line description. Empty query lists all.',
    inputs: [
      {
        name: 'query',
        type: 'string ≤ 200',
        required: true,
        description: 'Free text, e.g. "modal", "form input", "date".',
      },
      {
        name: 'category',
        type: "'foundations' | 'forms' | 'overlays' | 'navigation' | 'data-display' | 'feedback' | 'advanced'",
        description: 'Restrict to one category.',
      },
    ],
    args: { query: 'modal' },
    result: `{
  "count": 2,
  "results": [
    {
      "slug": "dialog",
      "name": "Dialog",
      "category": "overlays",
      "status": "stable",
      "description": "A window over the page for a task or a decision. Modal by default: …"
    },
    {
      "slug": "popover",
      "name": "Popover",
      "category": "overlays",
      "status": "stable",
      "description": "Rich, interactive content in a floating panel anchored to a trigger. …"
    }
  ]
}`,
  },
  {
    name: 'get_component',
    title: 'Get component API',
    description:
      'API summary of one component: when to use / not, parts with props, keyboard, accessibility notes, install command. No source code and no example code (see get_component_examples / get_component_source).',
    inputs: [
      {
        name: 'slug',
        type: 'string',
        required: true,
        description: 'Component slug from search_components, e.g. "button".',
      },
    ],
    args: { slug: 'button' },
    result: `{
  "slug": "button",
  "name": "Button",
  "category": "foundations",
  "status": "stable",
  "since": "0.1.0",
  "description": "Triggers an action. Five variants, three tones, three sizes, loading and disabled states.",
  "whenToUse": ["Submitting a form, confirming a dialog, starting an action.", …],
  …
  "parts": [{
    "name": "Button",
    "element": "button",
    "props": [{ "name": "variant", "type": "'solid' | 'soft' | 'outline' | 'ghost' | 'link'", "default": "'solid'", … }, …]
  }],
  "keyboard": ["Enter: Activates the button.", "Space: Activates the button."],
  …
  "import": "import { Button } from '@getnothing/ui';",
  "install": "npx @getnothing/cli add button"
}`,
  },
  {
    name: 'get_component_examples',
    title: 'Get component examples',
    description: 'Copy-pasteable TSX usage examples of one component (title, description, code).',
    inputs: [{ name: 'slug', type: 'string', required: true, description: 'Component slug.' }],
    args: { slug: 'button' },
    result: `{
  "slug": "button",
  "examples": [
    { "title": "Variants", "code": "<Button>Save</Button>\\n<Button variant=\\"soft\\">Save draft</Button>\\n…" },
    { "title": "Destructive", "code": "<Button tone=\\"danger\\">Delete project</Button>" },
    { "title": "Loading", "code": "<Button loading>Saving…</Button>" },
    { "title": "As a link", "description": "Navigation keeps link semantics.", "code": "<Button asChild variant=\\"outline\\">…" }
  ]
}`,
  },
  {
    name: 'get_component_source',
    title: 'Get component source',
    description:
      'Source of one file of a component (default: its main .tsx), plus the list of its other files. Also accepts "primitive:<name>" and "util:<name>". Large: call only when you must read or copy the implementation.',
    inputs: [
      {
        name: 'slug',
        type: 'string',
        required: true,
        description: 'Component slug, "primitive:<name>" or "util:<name>".',
      },
      { name: 'file', type: 'string', description: 'File path or base name from the file list, e.g. "button.css".' },
    ],
    args: { slug: 'button', file: 'index.ts' },
    result: `{
  "slug": "button",
  "path": "components/button/index.ts",
  "type": "component",
  "content": "export { Button } from './button.tsx';\\nexport type { ButtonProps, ButtonSize, ButtonTone, ButtonVariant } from './button.tsx';\\n",
  "files": [
    { "path": "components/button/button.css", "bytes": 6865 },
    { "path": "components/button/button.tsx", "bytes": 3279 },
    { "path": "components/button/index.ts", "bytes": 127 }
  ]
}`,
  },
  {
    name: 'get_component_dependencies',
    title: 'Get component dependencies',
    description:
      'Transitive closure of a component in install order (dependencies first), the files of each item and the npm packages needed.',
    inputs: [{ name: 'slug', type: 'string', required: true, description: 'Component slug.' }],
    args: { slug: 'button' },
    result: `{
  "slug": "button",
  "installOrder": [
    { "id": "util:compose-refs", "type": "util", "files": ["utils/compose-refs.ts"] },
    { "id": "util:cx", "type": "util", "files": ["utils/cx.ts"] },
    { "id": "primitive:slot", "type": "primitive", "files": ["primitives/slot/slot.tsx"] },
    { "id": "button", "type": "component", "files": ["components/button/button.css", "components/button/button.tsx", "components/button/index.ts"] }
  ],
  "npm": [],
  "install": "npx @getnothing/cli add button"
}`,
  },
  {
    name: 'list_themes',
    title: 'List themes',
    description: 'The built-in themes (name, label, description). Apply one with `data-nt-theme="<name>"`.',
    inputs: [],
    args: {},
    result: `{
  "themes": [
    { "name": "neutral", "label": "Neutral", "description": "The default: sober ink-on-paper, system fonts, soft radius and shadows.", "overrides": 0 },
    { "name": "neo-brutalist", "label": "Neo Brutalist", "description": "Square corners, thick ink borders, hard offset shadows and a vermilion primary.", "overrides": 51 },
    { "name": "editorial", "label": "Editorial", "description": "Serif typography on warm paper, hairline borders, generous density and calm motion.", "overrides": 44 },
    { "name": "site", "label": "Site", "description": "The official site: primer grey, graphite ink, a non-photo-blue accent and the Recursive type family.", "overrides": 40 }
  ]
}`,
  },
  {
    name: 'get_theme',
    title: 'Get theme',
    description: 'One built-in theme, as ready-to-use CSS or as JSON (token name to value).',
    inputs: [
      { name: 'name', type: 'string', required: true, description: 'Theme name from list_themes.' },
      { name: 'format', type: "'css' | 'json' = 'css'", description: 'Output format.' },
    ],
    args: { name: 'editorial', format: 'css' },
    result: `@layer nothing.theme {
  [data-nt-theme='editorial'] {
    --nt-background: light-dark(#f7f2e8, #1a1612);
    --nt-foreground: light-dark(#2a2118, #efe6d6);
    --nt-primary: light-dark(#8c2f2b, #e0a183);
    --nt-primary-foreground: light-dark(#fbf6ec, #1a1612);
    …
  }
}`,
  },
  {
    name: 'get_design_tokens',
    title: 'Get design tokens',
    description:
      'Design tokens (CSS custom properties). "foundation" tokens are what themes override; "semantic" tokens derive from them. Without filters returns a summary and the foundation tokens.',
    inputs: [
      { name: 'tier', type: "'foundation' | 'semantic'", description: 'Token tier.' },
      {
        name: 'category',
        type: 'string ≤ 40',
        description: 'e.g. color, typography, spacing, radius, shadow, motion.',
      },
    ],
    args: { category: 'radius' },
    result: `{
  "prefix": "nt",
  "layer": "nothing",
  "total": 158,
  "count": 9,
  "tokens": [
    { "cssVar": "--nt-radius", "tier": "foundation", "category": "radius", "value": "0.5rem", "description": "Base corner radius; every radius step derives from it." },
    { "cssVar": "--nt-radius-none", "tier": "semantic", "category": "radius", "value": "0", "description": "No rounding." },
    …
  ]
}`,
  },
  {
    name: 'search_icons',
    title: 'Search icons',
    description: 'Search the @getnothing/icons set (1,500+ icons, six styles) by name, tag or category.',
    inputs: [
      { name: 'query', type: 'string 1–100', required: true, description: 'e.g. "arrow", "settings", "user".' },
      { name: 'limit', type: 'integer 1–50 = 20', description: 'Max results (≤ 50).' },
    ],
    args: { query: 'arrow', limit: 3 },
    result: `{
  "total": 145,
  "results": [
    { "name": "arrow-arc-left", "component": "ArrowArcLeftIcon", "category": "arrows" },
    { "name": "arrow-arc-right", "component": "ArrowArcRightIcon", "category": "arrows" },
    { "name": "arrow-bend-double-up-left", "component": "ArrowBendDoubleUpLeftIcon", "category": "arrows" }
  ]
}`,
  },
  {
    name: 'get_icon',
    title: 'Get icon',
    description: 'One icon: its styles, tags, and the React import line.',
    inputs: [
      {
        name: 'name',
        type: 'string 1–100',
        required: true,
        description: 'Icon name in kebab-case, e.g. "arrow-right".',
      },
    ],
    args: { name: 'arrow-right' },
    result: `{
  "name": "arrow-right",
  "component": "ArrowRightIcon",
  "category": "arrows",
  "tags": ["arrow-right", "arrow", "right", "directional", "pointer", "pointing", "arrowhead"],
  "variants": ["thin", "light", "regular", "bold", "fill", "duotone"],
  "import": "import { ArrowRightIcon } from '@getnothing/icons';",
  "importDirect": "import { ArrowRightIcon } from '@getnothing/icons/icons/arrow-right';",
  "usage": "<ArrowRightIcon variant=\\"regular\\" title=\\"Label\\" />"
}`,
  },
  {
    name: 'generate_theme',
    title: 'Generate theme',
    description:
      'Generate a custom theme: CSS that overrides nothing ui foundation tokens inside `[data-nt-theme="<name>"]`. Semantic tokens (borders, surfaces, states) derive from the foundation ones. Inputs are validated; contrast issues are reported in notes.',
    inputs: [
      {
        name: 'name',
        type: 'string: a-z, 0-9, -; ≤ 40',
        required: true,
        description: 'Theme name; becomes the value of `data-nt-theme`.',
      },
      {
        name: 'primary',
        type: COLOUR,
        required: true,
        description: 'Brand colour: #rrggbb, or { light, dark }. The on-primary text colour is derived.',
      },
      { name: 'background', type: COLOUR, description: 'Page background: #rrggbb, or { light, dark }.' },
      { name: 'foreground', type: COLOUR, description: 'Text colour: #rrggbb, or { light, dark }.' },
      {
        name: 'radius',
        type: 'string: 0 or a px, rem, em length',
        description: 'Base corner radius, e.g. "0.375rem". Every radius step derives from it.',
      },
      {
        name: 'fontFamily',
        type: 'string 1–200',
        description: "CSS font stack for body text, e.g. 'Inter, system-ui, sans-serif'.",
      },
      {
        name: 'density',
        type: "'compact' | 'default' | 'comfortable' | number 0.7–1.4",
        description:
          'Control size and spacing multiplier: compact (0.85), default (1), comfortable (1.15) or a number.',
      },
    ],
    args: { name: 'ocean', primary: '#0a84ff', radius: '0.5rem' },
    result: `{
  "name": "ocean",
  "css": "@layer nothing.theme {\\n  [data-nt-theme=\\"ocean\\"] {\\n    --nt-primary: #0a84ff;\\n    --nt-primary-foreground: #0a0a0b;\\n    --nt-radius: 0.5rem;\\n  }\\n}\\n",
  "usage": "Load the CSS after the nothing ui styles, then set data-nt-theme=\\"ocean\\" on <html> or any container.",
  "notes": ["primary has the same value in light and dark; pass { light, dark } to tune each mode."]
}`,
  },
];

/** Steps of a replay: the question, the call, the result. */
const STEPS = 3;
const DELAYS = [250, 700, 900];

/** `{ "query": "modal" }`: arguments on one line, as compact as the server's own JSON but readable. */
function inline(args: Record<string, unknown>): string {
  return Object.keys(args).length === 0 ? '{}' : JSON.stringify(args, null, 1).replace(/\n\s*/g, ' ');
}

function Schema({ tool }: { tool: Tool }) {
  const copy = COPY[useI18n().locale];
  const id = `mcp-demo-schema-${tool.name}`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" tone="neutral" size="sm">
          {copy.schema}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="mcp-demo-schema" aria-labelledby={id} side="bottom" align="end">
        <h3 id={id}>{tool.name}</h3>
        <p>{tool.description}</p>
        <h4>{copy.input}</h4>
        {tool.inputs.length === 0 ? (
          <p>{copy.noArguments}</p>
        ) : (
          <dl>
            {tool.inputs.map((input) => (
              <div key={input.name}>
                <dt>
                  <code>{input.name}</code>
                  <span>{input.required ? copy.required : copy.optional}</span>
                </dt>
                <dd>
                  <code>{input.type}</code>
                  <span>{input.description}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <PopoverArrow />
      </PopoverContent>
    </Popover>
  );
}

export default function Demo() {
  const copy = COPY[useI18n().locale];
  const [name, setName] = useState(TOOLS[0]!.name);
  // Prerendered and before any interaction, the exchange is complete: the screen is never empty.
  const [step, setStep] = useState(STEPS);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const playing = useRef(false);
  const tool = TOOLS.find((entry) => entry.name === name) ?? TOOLS[0]!;
  const running = step < STEPS;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // During a replay, bring the newest message into the panel's view (its top first), without scrolling the page.
  useEffect(() => {
    if (!panel || !playing.current) return;
    if (step === 0) panel.scrollTop = 0;
    const latest = panel.querySelector<HTMLElement>(`[data-step="${step}"]`);
    if (latest) {
      const bottom = latest.offsetTop + latest.offsetHeight;
      panel.scrollTop = Math.min(latest.offsetTop - 12, Math.max(panel.scrollTop, bottom - panel.clientHeight + 12));
    }
    if (step === STEPS) playing.current = false;
  }, [panel, step]);

  const replay = () => {
    window.clearTimeout(timer.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(STEPS);
      return;
    }
    playing.current = true;
    setStep(0);
    let at = 0;
    const next = () => {
      at += 1;
      setStep(at);
      if (at < STEPS) timer.current = window.setTimeout(next, DELAYS[at]);
    };
    timer.current = window.setTimeout(next, DELAYS[0]);
  };

  const choose = (value: string) => {
    setName(value as ToolName);
    replay();
  };

  return (
    <Tabs className="mcp-demo" value={name} onValueChange={choose} variant="pills" size="sm">
      <div className="mcp-demo-picker" data-nd-part="1">
        <TabsList aria-label={copy.tool}>
          {TOOLS.map((entry) => (
            <TabsTrigger key={entry.name} value={entry.name}>
              {entry.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {TOOLS.map((entry) => (
        <TabsContent
          key={entry.name}
          value={entry.name}
          ref={entry.name === name ? setPanel : undefined}
          className="mcp-demo-panel"
        >
          <div className="mcp-demo-tool" data-nd-part="2">
            <p className="mcp-demo-tool-title">{entry.title}</p>
            <Schema tool={entry} />
          </div>

          <div className="mcp-demo-transcript" data-nd-part="3">
            <div className="mcp-demo-transcript-head">
              <Badge variant="soft" tone="neutral" size="sm">
                {copy.replay}
              </Badge>
              <span>{copy.exchange}</span>
              <IconButton aria-label={copy.runAgain} variant="ghost" tone="neutral" size="sm" onClick={replay}>
                <ArrowCounterClockwiseIcon />
              </IconButton>
            </div>
            {step >= 1 && (
              <div className="mcp-demo-message" data-step="1">
                <span className="mcp-demo-label">{copy.agent}</span>
                <p>{copy.questions[entry.name]}</p>
              </div>
            )}
            {step >= 2 && (
              <div className="mcp-demo-message" data-step="2" data-kind="call">
                <span className="mcp-demo-label">{copy.toolCall}</span>
                <pre>
                  <code>
                    <strong>{entry.name}</strong> {inline(entry.args)}
                  </code>
                </pre>
              </div>
            )}
            {step >= 3 && (
              <div className="mcp-demo-message" data-step="3" data-kind="result">
                <span className="mcp-demo-label">
                  {copy.result}
                  <Badge variant="soft" tone="info" size="sm">
                    {copy.example}
                  </Badge>
                </span>
                <pre>
                  <code>{entry.result}</code>
                </pre>
              </div>
            )}
            {running && <p className="mcp-demo-waiting">{step === 2 ? copy.waiting(entry.name) : '…'}</p>}
          </div>
        </TabsContent>
      ))}

      <dl className="nd-readout" data-nd-part="4">
        <div>
          <dt>{copy.tool}</dt>
          <dd>{tool.name}</dd>
        </div>
        <div>
          <dt>{copy.readOnly}</dt>
          <dd>{copy.yes}</dd>
        </div>
        <div>
          <dt>{copy.transport}</dt>
          <dd>stdio</dd>
        </div>
      </dl>
    </Tabs>
  );
}
