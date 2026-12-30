import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { createLayer, type Layer } from "@dopamine-studio/schema"
import { Inspector } from "@/editor/Inspector"

function EditableInspector({ initialLayer }: { initialLayer: Layer }) {
  const [layer, setLayer] = useState(initialLayer)
  return (
    <div style={{ width: "min(20rem, 90vw)" }}>
      <Inspector layer={layer} change={setLayer} />
    </div>
  )
}

const meta = {
  title: "Editor/Inspector",
  component: Inspector,
  args: { change: () => {} },
  render: ({ layer }) => <EditableInspector key={layer.id} initialLayer={layer} />,
} satisfies Meta<typeof Inspector>

export default meta

type Story = StoryObj<typeof meta>

export const Motion: Story = { args: { layer: createLayer("motion") } }
export const Particles: Story = { args: { layer: createLayer("particles") } }
