import { useEffect, useId, useRef } from "react"
import { localize, updatePreferences, useLanguage, useTheme } from "@/preferences"
import { Button } from "@/ui/Button"
import "@/ui/settings.css"

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const language = useLanguage()
  const theme = useTheme()
  const heading = useId()
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      aria-labelledby={heading}
      className="studio-settings"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <h2 id={heading}>{localize(language, "Settings", "設定")}</h2>
      <label>
        {localize(language, "Language", "言語")}
        <select
          value={language}
          onChange={(event) =>
            updatePreferences({ language: event.target.value === "ja" ? "ja" : "en" })
          }
        >
          <option value="en" lang="en">
            English
          </option>
          <option value="ja" lang="ja">
            日本語
          </option>
        </select>
      </label>
      <label>
        {localize(language, "Theme", "テーマ")}
        <select
          value={theme}
          onChange={(event) =>
            updatePreferences({ theme: event.target.value === "light" ? "light" : "dark" })
          }
        >
          <option value="light">{localize(language, "Light", "ライト")}</option>
          <option value="dark">{localize(language, "Dark", "ダーク")}</option>
        </select>
      </label>
      <Button type="button" onClick={onClose}>
        {localize(language, "Close", "閉じる")}
      </Button>
    </dialog>
  )
}
