const CONFIRM_MS = 1600

const ARROW_STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

const TRACE_CAPTIONS = {
  slow: 'One click on Arrange tiles in a Vue app: a 1.30s frame, almost all of it layout forced by line 13.',
  fixed: 'The same click after the fix: arrange() reads every height first, then writes, and the frame is gone.',
}

/** Copies `data-copy` to the clipboard and confirms it in the button's state label for a moment. */
function setUpCopyButtons() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
    const state = button.querySelector('.copy-state')

    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy ?? '')
      } catch {
        return
      }

      button.classList.add('copied')
      if (state) state.textContent = 'Copied'

      setTimeout(() => {
        button.classList.remove('copied')
        if (state) state.textContent = 'Copy'
      }, CONFIRM_MS)
    })
  }
}

/** The hero's trace switches between the slow click and the same click after the fix. */
function setUpFixToggle() {
  const trace = document.querySelector<HTMLElement>('.trace')
  const toggle = document.querySelector<HTMLButtonElement>('[data-fix-toggle]')
  const caption = document.getElementById('trace-caption')
  if (!trace || !toggle || !caption) return

  toggle.addEventListener('click', () => {
    const isFixed = trace.dataset.state !== 'fixed'

    trace.dataset.state = isFixed ? 'fixed' : 'slow'
    toggle.setAttribute('aria-pressed', String(isFixed))
    toggle.textContent = isFixed ? 'Show it before the fix' : 'Apply the fix'
    caption.textContent = isFixed ? TRACE_CAPTIONS.fixed : TRACE_CAPTIONS.slow
  })
}

/** The agent setup tabs: one shows its config; arrow keys move between tabs, as the ARIA tabs pattern expects. */
function setUpTabs() {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]

  const select = (tab: HTMLButtonElement) => {
    for (const other of tabs) {
      const isActive = other === tab
      other.setAttribute('aria-selected', String(isActive))
      other.tabIndex = isActive ? 0 : -1

      const panel = document.getElementById(other.getAttribute('aria-controls') ?? '')
      if (panel) panel.hidden = !isActive
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab))
    tab.addEventListener('keydown', (event) => {
      const step = ARROW_STEPS[event.key]
      if (!step) return

      event.preventDefault()
      const next = tabs[(index + step + tabs.length) % tabs.length]
      if (!next) return

      select(next)
      next.focus()
    })
  })
}

/** Loads the live panel after the page is up, so the still image carries the first paint. */
function setUpHeroPanel() {
  const container = document.querySelector<HTMLElement>('[data-showcase]')
  if (!container) return

  import('./showcase/mount').then(({ mountHeroPanel }) => mountHeroPanel(container))
}

setUpCopyButtons()
setUpFixToggle()
setUpTabs()
setUpHeroPanel()
