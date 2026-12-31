import { projectSchema, type Layer, type Project } from "@dopamine-studio/schema"

export type ExportFormat = "markdown" | "json" | "react" | "css"

export interface ExportOptions {
  target: string
  trigger: Project["trigger"]
  framework: "react" | "vanilla"
  language: "en" | "ja"
  runtime: boolean
  detail: "concise" | "detailed"
}

interface ExportFile {
  content: string
  filename: string
  mimeType: string
}

const formats = {
  markdown: ["md", "text/markdown"],
  json: ["json", "application/json"],
  react: ["tsx", "text/plain"],
  css: ["css", "text/css"],
} satisfies Record<ExportFormat, [string, string]>

type MotionLayer = Extract<Layer, { type: "motion" }>

function getCssLayer(project: Project): MotionLayer | undefined {
  const visuals = project.effects.filter((layer) => layer.enabled && layer.type !== "sound")
  return visuals.length === 1 && visuals[0].type === "motion" ? visuals[0] : undefined
}

export function supportsCss(project: Project): boolean {
  const result = projectSchema.safeParse(project)
  return result.success && getCssLayer(result.data) !== undefined
}

const copy = {
  en: {
    title: "Interaction Implementation",
    target: "Target",
    defaultTarget: "The existing control associated with this action.",
    trigger: "Trigger",
    triggers: {
      click: "When the existing control is activated by pointer or keyboard.",
      success: "Only after the action succeeds.",
      error: "Only after the action fails.",
    },
    implementation: "Implementation",
    requirements: "Requirements",
    configuration: "Effect Configuration",
    timeline: "Enabled Layers",
    business:
      "Preserve existing business logic, styling, and error handling. Edit only the files needed for this interaction.",
    react: "Attach the ref to the existing control and call play() from the selected event branch.",
    vanilla:
      "Attach the player to the existing DOM element and call play() from the selected event branch.",
    local:
      "Add the relevant packages from the Dopamine Studio source workspace or reference local package builds.",
    standalone:
      "Use the Web Animations API for motion, Canvas 2D for particles, and Web Audio for sound where needed. Keep the provided timings and values.",
    accessibility: [
      "Honor prefers-reduced-motion and preserve keyboard activation and focus.",
      "Enable sound only after an explicit user opt-in.",
      "Clean up animation resources on replay and unmount.",
      "In a browser, verify the selected trigger, the playback of enabled layers, and behavior with reduced motion enabled.",
    ],
    effects: {
      motion: "Interpolate motion keyframes at equal offsets with the configured easing.",
      particles: "Use the configured particle seed, emission direction, and spread.",
      glow: "Apply the configured color, opacity, and blur to the target glow.",
      sound: "Use the configured waveform, frequency sweep, and volume after opt-in.",
      counter: "Use a descendant with the data-counter attribute for the animated value.",
    },
  },
  ja: {
    title: "インタラクションの実装",
    target: "実装対象",
    defaultTarget: "この操作に対応する既存のコントロール。",
    trigger: "トリガー",
    triggers: {
      click: "既存のコントロールがポインターまたはキーボードで操作されたとき。",
      success: "操作が成功した後に限り再生する。",
      error: "操作が失敗した後に限り再生する。",
    },
    implementation: "組み込み手順",
    requirements: "要件と完了条件",
    configuration: "エフェクト設定",
    timeline: "有効なレイヤー",
    business:
      "既存の業務ロジック、スタイル、エラー処理を維持する。この操作に必要なファイルだけを変更する。",
    react: "既存のコントロールに ref を付け、指定したイベントの分岐で play() を呼び出す。",
    vanilla: "既存の DOM 要素にプレイヤーを紐付け、指定したイベントの分岐で play() を呼び出す。",
    local:
      "Dopamine Studio のソースワークスペースから必要なパッケージを追加するか、ローカルビルドを参照する。",
    standalone:
      "必要に応じてモーションに Web Animations API、パーティクルに Canvas 2D、音声に Web Audio を使う。設定のタイミングと値を維持する。",
    accessibility: [
      "prefers-reduced-motion に従い、キーボード操作とフォーカスを維持する。",
      "ユーザーの明示的な許可後に音声を有効にする。",
      "再生し直すときと、要素を取り除くときにアニメーションを解放する。",
      "ブラウザで選択したトリガー、有効なレイヤーの再生、モーションを減らす設定での挙動を確認する。",
    ],
    effects: {
      motion: "モーションのキーフレームを等間隔に配置し、指定したイージングで補間する。",
      particles: "指定したシード、放出方向、拡散角度でパーティクルを描画する。",
      glow: "対象の発光に指定した色、不透明度、ぼかしを適用する。",
      sound: "許可後に指定した波形、周波数の変化、音量を適用する。",
      counter: "data-counter 属性を持つ子孫要素にカウンターの値を表示する。",
    },
  },
}

function buildMarkdown(project: Project, options: ExportOptions): string {
  const strings = copy[options.language]
  const layers = project.effects.filter((layer) => layer.enabled)
  const types = new Set(layers.map((layer) => layer.type))
  const integration =
    options.framework === "react"
      ? "@dopamine-studio/react · useEffectPlayer<HTMLButtonElement>(effect, { sound: soundEnabled })"
      : "@dopamine-studio/runtime · createEffectPlayer({ target, effect, sound: soundEnabled })"
  const instructions = options.runtime
    ? [integration, strings.local, strings[options.framework]]
    : [options.framework === "react" ? "React" : "Vanilla DOM", strings.standalone]
  const timeline =
    options.detail === "detailed" && layers.length
      ? [
          `## ${strings.timeline}`,
          "",
          ...layers.map(
            ({ type, startMs, durationMs }) => `- ${type} · ${startMs}–${startMs + durationMs} ms`,
          ),
          "",
        ]
      : []
  const target = options.target.trim().slice(0, 240)
  return [
    `# ${strings.title}`,
    "",
    `## ${strings.target}`,
    "",
    target
      ? JSON.stringify(target).replace(
          /[<>`]/g,
          (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
        )
      : strings.defaultTarget,
    "",
    `## ${strings.trigger}`,
    "",
    strings.triggers[project.trigger],
    "",
    `## ${strings.implementation}`,
    "",
    ...instructions.map((instruction) => `- ${instruction}`),
    `- ${strings.business}`,
    ...Array.from(types, (type) => `- ${strings.effects[type]}`),
    "",
    ...timeline,
    `## ${strings.requirements}`,
    "",
    ...strings.accessibility.map((requirement) => `- ${requirement}`),
    "",
    `## ${strings.configuration}`,
    "",
    "```json",
    JSON.stringify(project, null, 2),
    "```",
    "",
  ].join("\n")
}

function buildReact(project: Project): string {
  const instructions = {
    click: 'Call playOn("click") in the existing button onClick handler.',
    success: 'Call playOn("success") in the existing action success branch.',
    error: 'Call playOn("error") in the existing action error branch.',
  }
  const hasCounter = project.effects.some(({ type, enabled }) => enabled && type === "counter")
  return [
    '"use client"',
    "",
    "// Depends on React and the local Dopamine Studio workspace packages.",
    "// Add their sources to your workspace or reference local package builds.",
    'import { useEffectPlayer } from "@dopamine-studio/react"',
    'import type { Project } from "@dopamine-studio/schema"',
    "",
    `const effect: Project = ${JSON.stringify(project, null, 2)}`,
    "",
    "// Attach ref to the existing button and keep its accessibility and handlers.",
    `// ${instructions[project.trigger]}`,
    ...(hasCounter
      ? ["// Render a descendant with the data-counter attribute for the value."]
      : []),
    "// Set soundEnabled only after explicit opt-in.",
    "export function useInteractionEffect(soundEnabled = false) {",
    "  const { ref, play } = useEffectPlayer<HTMLButtonElement>(effect, { sound: soundEnabled })",
    "",
    '  function playOn(event: Project["trigger"]) {',
    "    if (event === effect.trigger) play()",
    "  }",
    "",
    "  return { ref, playOn }",
    "}",
    "",
  ].join("\n")
}

const motionDeclarations: Record<MotionLayer["config"]["property"], (value: number) => string> = {
  x: (value) => `transform: translateX(${value}px)`,
  y: (value) => `transform: translateY(${value}px)`,
  rotate: (value) => `transform: rotate(${value}deg)`,
  scale: (value) => `transform: scale(${value})`,
  opacity: (value) => `opacity: ${value}`,
}

function buildCss(project: Project): string {
  const layer = getCssLayer(project)
  if (!layer) {
    throw new Error("CSS export requires a single enabled motion layer as the only visual layer.")
  }
  const { property, easing, keyframes } = layer.config
  const name = `dopamine-${project.id}`
  const frames = keyframes.map((value, index) => {
    const percent = Number(((100 * index) / (keyframes.length - 1)).toFixed(6))
    return `  ${percent}% { ${motionDeclarations[property](value)}; }`
  })
  return [
    `/* Add .${name} on the "${project.trigger}" event. Remove it before reapplying to replay. */`,
    `@keyframes ${name} {`,
    ...frames,
    "}",
    "",
    `.${name} {`,
    `  animation: ${name} ${layer.durationMs}ms ${easing} ${layer.startMs}ms;`,
    ...(property === "opacity" ? [] : ["  animation-composition: add;"]),
    "}",
    "",
    "@media (prefers-reduced-motion: reduce) {",
    `  .${name} { animation: none; }`,
    "}",
    "",
  ].join("\n")
}

export function exportEffect(
  project: Project,
  format: ExportFormat,
  options: Partial<ExportOptions> = {},
): ExportFile {
  const validated = projectSchema.parse(project)
  const settings: ExportOptions = {
    target: "",
    trigger: validated.trigger,
    framework: "react",
    language: "en",
    runtime: true,
    detail: "concise",
    ...options,
  }
  const configured = { ...validated, trigger: settings.trigger }
  const builders: Record<ExportFormat, () => string> = {
    markdown: () => buildMarkdown(configured, settings),
    react: () => buildReact(configured),
    css: () => buildCss(validated),
    json: () => `${JSON.stringify(validated, null, 2)}\n`,
  }
  const [extension, mimeType] = formats[format]
  return { content: builders[format](), filename: `${validated.id}.${extension}`, mimeType }
}
