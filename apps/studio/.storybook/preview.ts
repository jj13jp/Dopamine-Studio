import type { Preview } from "@storybook/react-vite"
import "@/i18n"

import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@/style.css"
import "@/editor/editor.css"

const preview: Preview = {
  parameters: { layout: "centered" },
}

export default preview
