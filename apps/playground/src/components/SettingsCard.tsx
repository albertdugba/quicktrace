/** @jsxImportSource preact */
import { useState } from 'preact/hooks'

function blockFor(ms: number) {
  const end = performance.now() + ms
  while (performance.now() < end) {
    // Busy-wait: simulates expensive synchronous work.
  }
}

export function SettingsCard() {
  const [savedAt, setSavedAt] = useState<string>()

  function saveSettings() {
    blockFor(350) // pretend to serialise and validate a huge form
    setSavedAt(new Date().toLocaleTimeString())
  }

  return (
    <article class="card">
      <h2>Slow click</h2>
      <p>The handler blocks the main thread for ~350ms before the UI can update.</p>
      <button id="save-settings" onClick={saveSettings}>
        Save settings
      </button>
      <output>{savedAt ? `Saved at ${savedAt}` : ''}</output>
    </article>
  )
}
