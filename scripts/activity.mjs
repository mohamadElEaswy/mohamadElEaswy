// Draws activity-light.svg and activity-dark.svg from the GitHub API.
// Usage: GITHUB_TOKEN=... LOGIN=... node scripts/activity.mjs <output folder>
//        node scripts/activity.mjs <output folder> <saved response.json>
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const [out = 'dist', saved] = process.argv.slice(2)

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC,
                 orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes { languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } }
    }
  }
}`

async function load() {
  if (saved) return JSON.parse(await readFile(saved, 'utf8'))
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: process.env.LOGIN } }),
  })
  const body = await res.json()
  if (!res.ok || body.errors) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body)}`)
  return body
}

const { user } = (await load()).data
const calendar = user.contributionsCollection.contributionCalendar
const weeks = calendar.weeks.map((w) => w.contributionDays)
const days = weeks.flat()

let longest = 0
let run = 0
for (const d of days) {
  run = d.contributionCount ? run + 1 : 0
  longest = Math.max(longest, run)
}
const activeDays = days.filter((d) => d.contributionCount).length
const busiest = days.reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a))

// Color steps follow the quartiles of the active days, so one huge day does not wash out the rest.
const sorted = days.map((d) => d.contributionCount).filter(Boolean).sort((a, b) => a - b)
const cut = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * (sorted.length - 1))] ?? 0)
const level = (n) => (n ? 1 + cut.filter((c) => n > c).length : 0)

const sizes = {}
for (const repo of user.repositories.nodes)
  for (const { size, node } of repo.languages.edges) sizes[node.name] = (sizes[node.name] ?? 0) + size
const totalSize = Object.values(sizes).reduce((a, b) => a + b, 0) || 1
const languages = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 6)
  .map(([name, size]) => ({ name, share: size / totalSize }))

const month = (date, opts) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts })
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const num = (n) => n.toLocaleString('en-US')

const themes = {
  light: { surface: '#ffffff', border: '#d1d9e0', ink: '#191919', muted: '#666666', bar: '#257de0', steps: ['#efefef', '#9dc8f7', '#519ced', '#2370cd', '#0e3d7e'] },
  dark: { surface: '#0d1117', border: '#30363d', ink: '#efefef', muted: '#9c9c9c', bar: '#338ced', steps: ['#21262d', '#0e3d7e', '#1b64be', '#519ced', '#b6d5f8'] },
}

function draw(t) {
  const W = 840
  const X = 56
  const Y = 142
  const STEP = 14
  const text = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" font-size="${o.size ?? 12}" fill="${o.fill ?? t.muted}"${o.bold ? ' font-weight="600"' : ''}${o.end ? ' text-anchor="end"' : ''}>${esc(s)}</text>`

  const stats = [
    [num(calendar.totalContributions), 'contributions in the last year'],
    [num(activeDays), 'active days'],
    [`${num(longest)} days`, 'longest streak'],
    [num(busiest.contributionCount), `busiest day, ${month(busiest.date, { month: 'short', day: 'numeric' })}`],
  ].map(([value, label], i) => {
    const x = [24, 264, 424, 604][i]
    return text(x, 52, value, { size: 26, fill: t.ink, bold: true }) + text(x, 74, label)
  })

  const months = []
  let lastX = -99
  weeks.forEach((w, i) => {
    const changed = i === 0 || w[0].date.slice(0, 7) !== weeks[i - 1][0].date.slice(0, 7)
    const x = X + i * STEP
    // A partial first month would collide with the next label, so it is left out.
    const partial = i === 0 && weeks.slice(1, 3).some((n) => n[0].date.slice(0, 7) !== w[0].date.slice(0, 7))
    if (changed && !partial && x - lastX > 28 && i < weeks.length - 1) {
      months.push(text(x, Y - 10, month(w[0].date, { month: 'short' })))
      lastX = x
    }
  })
  const weekdays = [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']].map(([d, s]) => text(24, Y + d * STEP + 10, s, { size: 11 }))
  const cells = weeks.flatMap((w, i) => w.map((d) =>
    `<rect x="${X + i * STEP}" y="${Y + d.weekday * STEP}" width="12" height="12" rx="2.5" fill="${t.steps[level(d.contributionCount)]}"><title>${d.contributionCount} on ${d.date}</title></rect>`))

  const legendY = Y + 7 * STEP + 12
  const legend = text(W - 144, legendY + 10, 'Less', { size: 11, end: true })
    + t.steps.map((c, i) => `<rect x="${W - 136 + i * STEP}" y="${legendY}" width="12" height="12" rx="2.5" fill="${c}"/>`).join('')
    + text(W - 60, legendY + 10, 'More', { size: 11 })

  const top = legendY + 54
  const max = languages[0]?.share ?? 1
  const bars = languages.map(({ name, share }, i) => {
    const x = i % 2 ? 440 : 24
    const y = top + 28 + Math.floor(i / 2) * 26
    const pct = share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`
    const w = Math.max(3, (share / max) * 190)
    return text(x, y + 9, name, { fill: t.ink })
      + `<rect x="${x + 120}" y="${y}" width="${w.toFixed(1)}" height="10" rx="3" fill="${t.bar}"/>`
      + text(x + 128 + w, y + 9, pct)
  })
  const H = top + 28 + Math.ceil(languages.length / 2) * 26 + 12
  const label = `${num(calendar.totalContributions)} GitHub contributions in the last year, ${activeDays} active days, longest streak ${longest} days`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="8" fill="${t.surface}" stroke="${t.border}"/>
${stats.join('')}
${months.join('')}${weekdays.join('')}
${cells.join('\n')}
${legend}
${languages.length ? text(24, top, 'Languages in my public repositories', { size: 13, fill: t.ink, bold: true }) : ''}
${bars.join('')}
</svg>
`
}

await mkdir(out, { recursive: true })
for (const [name, theme] of Object.entries(themes)) await writeFile(`${out}/activity-${name}.svg`, draw(theme))
console.log(`${calendar.totalContributions} contributions, ${languages.map((l) => l.name).join(', ')}`)
