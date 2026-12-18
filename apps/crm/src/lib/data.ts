/**
 * Deterministic fake data for Relay, a fictional CRM used to exercise
 * Quicktrace on a realistic app. Seeded, so every reload is identical.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(42)
const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min))

function contactStatus(): ContactStatus {
  if (rand() < 0.45) return 'Lead'
  if (rand() < 0.8) return 'Customer'
  return 'Churned'
}

const FIRST = [
  'Ada',
  'Kwame',
  'Lena',
  'Mateo',
  'Priya',
  'Tomás',
  'Yuki',
  'Amara',
  'Noah',
  'Sofia',
  'Ibrahim',
  'Chloe',
  'Ravi',
  'Elena',
  'Kofi',
  'Hannah',
  'Diego',
  'Mei',
  'Oliver',
  'Zara',
  'Lucas',
  'Nia',
  'Felix',
  'Aisha',
  'Jonas',
  'Leila',
  'Marcus',
  'Ingrid',
  'Samuel',
  'Esi',
]
const LAST = [
  'Mensah',
  'Okafor',
  'Lindqvist',
  'García',
  'Sharma',
  'Novak',
  'Tanaka',
  'Boateng',
  'Fischer',
  'Rossi',
  'Haddad',
  'Dubois',
  'Patel',
  'Ivanova',
  'Asante',
  'Müller',
  'Silva',
  'Chen',
  'Walsh',
  'Khan',
  'Moreau',
  'Owusu',
  'Berg',
  'Nakamura',
  'Costa',
  'Adeyemi',
  'Larsen',
  'Kowalski',
  'Ortiz',
  'Quaye',
]
const COMPANIES = [
  'Northwind Labs',
  'Brightpath',
  'Cobalt & Co',
  'Fernhill',
  'Granite Systems',
  'Harbor Freight Tech',
  'Iris Analytics',
  'Juniper Health',
  'Kestrel Logistics',
  'Lumen Retail',
  'Meridian Bank',
  'Nimbus Cloud',
  'Oakline Studio',
  'Pinecrest Foods',
  'Quarry Media',
  'Redwood Legal',
  'Saltmarsh Energy',
  'Tidewater Travel',
  'Umber Design',
  'Vantage Robotics',
  'Willow Education',
  'Yardley Insurance',
  'Zephyr Mobility',
  'Atlas Freight',
]
const TITLES = [
  'CEO',
  'CTO',
  'Head of Sales',
  'VP Marketing',
  'Operations Lead',
  'Product Manager',
  'Procurement',
  'Engineering Manager',
  'Founder',
  'CFO',
  'Account Director',
]
const CITIES = [
  'Accra',
  'Lagos',
  'London',
  'Berlin',
  'Lisbon',
  'Toronto',
  'Austin',
  'Nairobi',
  'Singapore',
  'Stockholm',
  'São Paulo',
  'Tokyo',
]
const TAGS = ['enterprise', 'smb', 'trial', 'renewal', 'champion', 'at-risk', 'partner', 'inbound', 'event', 'referral']
const OWNERS = ['Ada Mensah', 'Felix Berg', 'Priya Sharma', 'Kofi Asante', 'Mei Chen']

export type ContactStatus = 'Lead' | 'Customer' | 'Churned'
export interface Contact {
  id: number
  name: string
  email: string
  company: string
  title: string
  city: string
  status: ContactStatus
  value: number
  lastContacted: number
  tags: string[]
}

export const STAGES = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'] as const
export type Stage = (typeof STAGES)[number]
export interface Deal {
  id: number
  title: string
  company: string
  contactId: number
  value: number
  stage: Stage
  owner: string
  probability: number
  closeDate: number
}

export interface Message {
  id: number
  contactId: number
  from: string
  subject: string
  preview: string
  body: string
  date: number
  unread: boolean
  starred: boolean
}

export interface Activity {
  id: number
  kind: 'call' | 'email' | 'meeting' | 'deal' | 'note'
  text: string
  who: string
  at: number
}

export interface Transaction {
  at: number
  region: 'EMEA' | 'Americas' | 'APAC'
  product: 'Starter' | 'Growth' | 'Scale'
  amount: number
}

const NOW = Date.UTC(2026, 11, 1)
const DAY = 86_400_000

export const contacts: Contact[] = Array.from({ length: 5000 }, (_, i) => {
  const first = pick(FIRST)
  const last = pick(LAST)
  const company = pick(COMPANIES)
  return {
    id: i + 1,
    name: `${first} ${last}`,
    email: `${first}.${last}@${company.toLowerCase().replace(/[^a-z]/g, '')}.com`.toLowerCase(),
    company,
    title: pick(TITLES),
    city: pick(CITIES),
    status: contactStatus(),
    value: between(800, 120_000),
    lastContacted: NOW - between(0, 180) * DAY,
    tags: Array.from({ length: between(0, 4) }, () => pick(TAGS)).filter((t, j, a) => a.indexOf(t) === j),
  }
})

export const deals: Deal[] = Array.from({ length: 240 }, (_, i) => {
  const contact = pick(contacts)
  const stage = pick(STAGES)
  return {
    id: i + 1,
    title: `${pick(['Annual', 'Pilot', 'Expansion', 'Renewal', 'Platform', 'Team'])} ${pick(['licence', 'rollout', 'contract', 'upgrade', 'plan'])}`,
    company: contact.company,
    contactId: contact.id,
    value: between(2_000, 250_000),
    stage,
    owner: pick(OWNERS),
    probability: { Lead: 10, Qualified: 30, Proposal: 55, Negotiation: 75, Won: 100 }[stage],
    closeDate: NOW + between(-30, 120) * DAY,
  }
})

const SENTENCES = [
  'Thanks for the walkthrough yesterday, the team was impressed.',
  'Could you send over the updated pricing for 40 seats?',
  'We need SSO and audit logs before procurement will sign off.',
  'Following up on the proposal from last week.',
  'Our renewal is coming up and I would like to discuss the roadmap.',
  'Is there a way to export everything to our data warehouse?',
  'The integration with our billing system is working well now.',
  'Can we move the call to Thursday afternoon instead?',
  'Legal has a few redlines on the MSA, attached here.',
  'Loving the new dashboard, the reports load much faster.',
]

export const messages: Message[] = Array.from({ length: 1200 }, (_, i) => {
  const contact = pick(contacts)
  const paragraphs = Array.from({ length: between(6, 14) }, () =>
    Array.from({ length: between(3, 7) }, () => pick(SENTENCES)).join(' '),
  )
  const body = paragraphs
    .map((p, j) => (j === 2 ? `${p} See https://docs.example.com/guides/${between(100, 999)} for details.` : p))
    .join('\n\n')
  return {
    id: i + 1,
    contactId: contact.id,
    from: contact.name,
    subject:
      pick(['Re: ', 'Fwd: ', '', '']) +
      pick([
        'Pricing for next year',
        'Quick question',
        'Contract redlines',
        'Onboarding schedule',
        'Renewal',
        'Feature request',
        'Invoice #' + between(1000, 9999),
        'Intro call',
      ]),
    preview: pick(SENTENCES),
    body,
    date: NOW - i * between(20, 90) * 60_000,
    unread: rand() < 0.3,
    starred: rand() < 0.08,
  }
})

export const activity: Activity[] = Array.from({ length: 40 }, (_, i) => {
  const kind = pick(['call', 'email', 'meeting', 'deal', 'note'] as const)
  const c = pick(contacts)
  const text = {
    call: `Called ${c.name} at ${c.company}`,
    email: `Emailed ${c.name} about the proposal`,
    meeting: `Demo with ${c.company}`,
    deal: `Moved ${c.company} deal to ${pick(STAGES)}`,
    note: `Added a note on ${c.name}`,
  }[kind]
  return { id: i + 1, kind, text, who: pick(OWNERS), at: NOW - i * between(15, 120) * 60_000 }
})

/** 60,000 raw transactions for the reports page, generated on demand (it's a lot). */
export function generateTransactions(): Transaction[] {
  const r = mulberry32(7)
  const regions = ['EMEA', 'Americas', 'APAC'] as const
  const products = ['Starter', 'Growth', 'Scale'] as const
  return Array.from({ length: 60_000 }, () => ({
    at: NOW - Math.floor(r() * 365) * DAY,
    region: regions[Math.floor(r() * 3)]!,
    product: products[Math.floor(r() * 3)]!,
    amount: Math.round(50 + r() * r() * 4000),
  }))
}

export const OWNER_NAMES = OWNERS
export const TODAY = NOW

export function money(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1000) return `$${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`
  return `$${n}`
}

export function relativeDate(t: number): string {
  const days = Math.round((NOW - t) / DAY)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days}d ago`
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
