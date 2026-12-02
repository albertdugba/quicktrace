import { Monitor, Moon, Sun } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Card, PageHeader } from '../components/ui'
import { type ThemeChoice, useApp, useTheme, useToast } from '../lib/state'

/** The control page: plain forms, local state, nothing expensive. It should come out clean. */
export function Settings() {
  const { user } = useApp()
  const { choice, setChoice } = useTheme()
  const toast = useToast()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [prefs, setPrefs] = useState({ digest: true, mentions: true, deals: false, product: false })
  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!emailValid) return
    toast('Profile saved')
  }

  return (
    <div className="page narrow">
      <PageHeader title="Settings" description="Your profile, notifications and appearance" />

      <Card title="Profile">
        <form className="form" onSubmit={save}>
          <label>
            <span>Full name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span>Email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!emailValid} />
            {!emailValid && <small className="error">Enter a valid email address</small>}
          </label>
          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={!emailValid}>
              Save changes
            </button>
          </div>
        </form>
      </Card>

      <Card title="Appearance">
        <div className="theme-choices">
          {(
            [
              ['light', 'Light', Sun],
              ['dark', 'Dark', Moon],
              ['system', 'System', Monitor],
            ] as const
          ).map(([value, label, Icon]) => (
            <label key={value} className={`theme-choice${choice === value ? ' on' : ''}`}>
              <input
                type="radio"
                name="theme"
                checked={choice === value}
                onChange={() => setChoice(value as ThemeChoice)}
              />
              <Icon size={16} />
              {label}
            </label>
          ))}
        </div>
      </Card>

      <Card title="Notifications">
        {(
          [
            ['digest', 'Daily digest', 'A summary of pipeline changes every morning'],
            ['mentions', 'Mentions', 'When a teammate mentions you in a note'],
            ['deals', 'Deal updates', 'When a deal you own changes stage'],
            ['product', 'Product news', 'Occasional updates about new features'],
          ] as const
        ).map(([key, label, hint]) => (
          <label key={key} className="switch-row">
            <div>
              <strong>{label}</strong>
              <span className="muted">{hint}</span>
            </div>
            <input
              type="checkbox"
              role="switch"
              checked={prefs[key]}
              onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
            />
          </label>
        ))}
      </Card>
    </div>
  )
}
