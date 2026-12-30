import { createEffectPlayer } from "@dopamine-studio/runtime"
import { presets } from "@dopamine-studio/presets"

const target = document.querySelector("button")!
const result = document.querySelector("output")!
const failure = document.querySelector<HTMLInputElement>("#fail")!
const effect = presets.find(({ project }) => project.id === "success")!.project
const player = createEffectPlayer({ target, effect })

target.addEventListener("click", () => {
  player.cancel()
  if (failure.checked) {
    result.value = "Save failed"
    return
  }
  result.value = "Saved"
  player.play()
})
window.addEventListener("pagehide", (event) => {
  if (event.persisted) player.cancel()
  else player.dispose()
})
