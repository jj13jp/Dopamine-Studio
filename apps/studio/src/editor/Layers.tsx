import { DragDropProvider } from "@dnd-kit/react"
import { localize, useLanguage } from "@/preferences"
import { useSortable, isSortable } from "@dnd-kit/react/sortable"
import { GripVertical, Eye, EyeOff, Copy, Trash2 } from "lucide-react"
import { createLayer, type Layer } from "@dopamine-studio/schema"
const types = ["motion", "particles", "glow", "sound", "counter"] as const
const japaneseTypes = {
  motion: "モーション",
  particles: "パーティクル",
  glow: "発光",
  sound: "サウンド",
  counter: "カウンター",
}
export function layerLabel(language: ReturnType<typeof useLanguage>, layer: Layer) {
  const defaultName = layer.type[0].toUpperCase() + layer.type.slice(1)
  return layer.name === defaultName
    ? localize(language, layer.name, japaneseTypes[layer.type])
    : layer.name
}
type Props = {
  layers: Layer[]
  selected?: string
  select: (id: string) => void
  update: (layers: Layer[]) => void
}
function Row({
  layer,
  index,
  selected,
  select,
  update,
  layers,
}: Props & { layer: Layer; index: number }) {
  const language = useLanguage()
  const name = layerLabel(language, layer)
  const { ref, handleRef } = useSortable({ id: layer.id, index })
  return (
    <div ref={ref} className={"layer " + layer.type} data-active={selected === layer.id}>
      <button
        type="button"
        ref={handleRef}
        aria-label={localize(language, "Move " + name, name + "を移動")}
      >
        <GripVertical />
      </button>
      <button type="button" className="layerName" onClick={() => select(layer.id)}>
        <i />
        {name}
      </button>
      <button
        type="button"
        aria-label={localize(language, "Enable " + name, name + "の有効化")}
        aria-pressed={layer.enabled}
        onClick={() => update(layers.with(index, { ...layer, enabled: !layer.enabled }))}
      >
        {layer.enabled ? <Eye /> : <EyeOff />}
      </button>
    </div>
  )
}
export function Layers(props: Props) {
  const language = useLanguage()
  const { layers, selected, select, update } = props
  const item = layers.find((l) => l.id === selected)
  function add(layer: Layer) {
    update([...layers, layer])
    select(layer.id)
  }
  return (
    <aside className="layers">
      <h3>
        {localize(language, "Layers", "レイヤー")} <span>{layers.length}</span>
      </h3>
      <DragDropProvider
        onDragEnd={({ operation, canceled }) => {
          const source = operation.source
          if (canceled || !isSortable(source) || source.initialIndex === source.index) return
          const next = layers.slice()
          next.splice(source.index, 0, ...next.splice(source.initialIndex, 1))
          update(next)
        }}
      >
        {layers.map((layer, index) => (
          <Row {...props} key={layer.id} layer={layer} index={index} />
        ))}
      </DragDropProvider>
      <div className="layerActions">
        <select
          disabled={layers.length >= 24}
          aria-label={localize(language, "Add layer", "レイヤーを追加")}
          value=""
          onChange={(e) => {
            const type = types.find((t) => t === e.target.value)
            if (type) add(createLayer(type))
          }}
        >
          <option disabled value="">
            {localize(language, "+ Add layer", "＋ レイヤーを追加")}
          </option>
          {types.map((t) => (
            <option key={t} value={t}>
              {localize(language, t, japaneseTypes[t])}
            </option>
          ))}
        </select>
        <button
          type="button"
          title={localize(language, "Duplicate layer", "レイヤーを複製")}
          disabled={!item || layers.length >= 24}
          onClick={() =>
            item &&
            add({ ...item, id: crypto.randomUUID(), name: item.name.slice(0, 75) + " copy" })
          }
        >
          <Copy />
        </button>
        <button
          type="button"
          title={localize(language, "Delete layer", "レイヤーを削除")}
          disabled={!item}
          onClick={() => update(layers.filter((l) => l.id !== selected))}
        >
          <Trash2 />
        </button>
      </div>
    </aside>
  )
}
