// Draws the skyline at the top of the README (activity-light.svg and activity-dark.svg)
// from the GitHub API. Each tower is one day of the last year.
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
const max = Math.max(1, ...days.map((d) => d.contributionCount))

// Color steps follow the quartiles of the active days, so one huge day does not wash out the rest.
const sorted = days.map((d) => d.contributionCount).filter(Boolean).sort((a, b) => a - b)
const cut = [0.25, 0.5, 0.75].map((q) => sorted[Math.floor(q * (sorted.length - 1))] ?? 0)
const level = (n) => (n ? 1 + cut.filter((c) => n > c).length : 0)

const num = (n) => n.toLocaleString('en-US')
const monthName = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' })
const shade = (hex, f) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')

const themes = {
  light: { sky: '#d6e8f8', ink: '#0f2a4a', muted: '#38567a', sun: '#fff4c2', tops: ['#eef4fa', '#a9cbee', '#5f9ddd', '#1f63b0', '#f0643f'] },
  dark: { sky: '#0c1a33', ink: '#ffffff', muted: '#b4c8e6', sun: '#f4efd8', tops: ['#1c2c4f', '#2f5391', '#4b83d1', '#9cc4f5', '#ffae57'] },
}

function draw(t, dark) {
  const W = 840
  const H = 470
  const A = 12.9 // half width of one day
  const B = 4.7 // half depth of one day
  const at = (week, day) => [112 + (week - day) * A, 158 + (week + day) * B]
  const p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const text = (x, y, s, size, fill, attrs = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${attrs}>${s}</text>`
  const bold = 'font-weight="700"'

  const towers = weeks.flatMap((week, i) => week.map((d) => {
    const [x, y] = at(i, d.weekday)
    const h = 3 + (d.contributionCount / max) * 108
    const c = t.tops[level(d.contributionCount)]
    const [a, b] = [A * 0.9, B * 0.9]
    return {
      depth: i + d.weekday,
      svg: `<path d="M${p(x - a, y - h)}L${p(x, y + b - h)}V${(y + b).toFixed(1)}L${p(x - a, y)}Z" fill="${shade(c, 0.8)}"/>`
        + `<path d="M${p(x + a, y - h)}L${p(x, y + b - h)}V${(y + b).toFixed(1)}L${p(x + a, y)}Z" fill="${shade(c, 0.62)}"/>`
        + `<path d="M${p(x - a, y - h)}L${p(x, y - b - h)}L${p(x + a, y - h)}L${p(x, y + b - h)}Z" fill="${c}"/>`,
    }
  })).sort((a, b) => a.depth - b.depth)

  let last = -9
  const months = weeks.map((week, i) => {
    const isNew = i > 0 && week[0].date.slice(0, 7) !== weeks[i - 1][0].date.slice(0, 7)
    if (!isNew || i - last < 4 || i > weeks.length - 2) return ''
    last = i
    const [x, y] = at(i, 7)
    return text((x - 4).toFixed(1), (y + 13).toFixed(1), monthName(week[0].date), 13, t.muted, 'text-anchor="end"')
  })

  const stars = dark
    ? [[470, 40], [560, 96], [610, 34], [660, 130], [704, 52], [520, 150], [806, 170], [770, 210]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')
    : ''
  const stats = [[num(calendar.totalContributions), 'contributions'], [num(activeDays), 'active days'], [num(longest), 'day best streak']]
    .map(([value, label], i) => text([32, 176, 296][i], 414, value, 34, t.ink, bold) + text([32, 176, 296][i], 438, label, 16, t.muted))
  const label = `Mohamed Easwy, mobile application engineer. A skyline of ${num(calendar.totalContributions)} GitHub contributions in the last year, one tower per day.`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<rect width="${W}" height="${H}" rx="14" fill="${t.sky}"/>
<circle cx="762" cy="78" r="34" fill="${t.sun}"/>${stars}
${text(32, 62, 'Mohamed Easwy', 42, t.ink, bold)}
${text(32, 92, 'Mobile application engineer', 21, t.muted)}
${towers.map((x) => x.svg).join('\n')}
${months.join('')}
${stats.join('')}
</svg>
`
}

await mkdir(out, { recursive: true })
for (const [name, theme] of Object.entries(themes)) await writeFile(`${out}/activity-${name}.svg`, draw(theme, name === 'dark'))
console.log(`${calendar.totalContributions} contributions`)
