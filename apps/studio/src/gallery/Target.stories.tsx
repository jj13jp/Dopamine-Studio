import type { Meta, StoryObj } from '@storybook/react-vite'
import { presets } from '@dopamine-studio/presets'
import { useEffectPlayer } from '@dopamine-studio/react'
import type { Project } from '@dopamine-studio/schema'
import { Target, theme } from '@/gallery/Target'

function InteractiveTarget({ project }: { project: Project }) {
  const { ref, play } = useEffectPlayer<HTMLButtonElement>(project)
  return (
    <button
      type="button"
      ref={ref}
      aria-label={`Play ${project.name}`}
      onClick={play}
      {...theme(project)}
    >
      <Target project={project} />
    </button>
  )
}

const meta = {
  title: 'Gallery/Target',
  component: Target,
  render: (args) => <InteractiveTarget {...args} />,
} satisfies Meta<typeof Target>

export default meta

type Story = StoryObj<typeof meta>

export const Success: Story = {
  args: { project: presets.find(({ project }) => project.id === 'success')!.project },
}

export const Reward: Story = {
  args: { project: presets.find(({ project }) => project.id === 'reward')!.project },
}
