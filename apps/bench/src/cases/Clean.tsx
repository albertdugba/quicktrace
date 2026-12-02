import { useState } from 'react'

/** Control: small, well-behaved page. A good tool reports nothing here. */
export function Clean() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  return (
    <main>
      <h2>Settings</h2>
      <button onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'Show'} details</button>
      {open && <p>Details are shown here.</p>}
      <p>
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      </p>
      <p>Hello {name || 'there'}.</p>
    </main>
  )
}
