import { DragDropProvider } from "@dnd-kit/react"
import { useSortable, isSortable } from "@dnd-kit/react/sortable"
import { GripVertical, Eye, EyeOff, Copy, Trash2 } from "lucide-react"
import { createLayer, type Layer } from "@dopamine-studio/schema"
const types = ["motion", "particles", "glow", "sound", "counter"] as const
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
  const { ref, handleRef } = useSortable({ id: layer.id, index })
  return (
    <div ref={ref} className={"layer " + layer.type} data-active={selected === layer.id}>
      <button type="button" ref={handleRef} aria-label={"Move " + layer.name}>
        <GripVertical />
      </button>
      <button type="button" className="layerName" onClick={() => select(layer.id)}>
        <i />
        {layer.name}
      </button>
      <button
        type="button"
        aria-label={"Enable " + layer.name}
        aria-pressed={layer.enabled}
        onClick={() => update(layers.with(index, { ...layer, enabled: !layer.enabled }))}
      >
        {layer.enabled ? <Eye /> : <EyeOff />}
      </button>
    </div>
  )
}
export function Layers(props: Props) {
  const { layers, selected, select, update } = props
  const item = layers.find((l) => l.id === selected)
  function add(layer: Layer) {
    update([...layers, layer])
    select(layer.id)
  }
  return (
    <aside className="layers">
      <h3>
        Layers <span>{layers.length}</span>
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
          aria-label="Add layer"
          value=""
          onChange={(e) => {
            const type = types.find((t) => t === e.target.value)
            if (type) add(createLayer(type))
          }}
        >
          <option disabled value="">
            + Add layer
          </option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button
          type="button"
          title="Duplicate layer"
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
          title="Delete layer"
          disabled={!item}
          onClick={() => update(layers.filter((l) => l.id !== selected))}
        >
          <Trash2 />
        </button>
      </div>
    </aside>
  )
}
