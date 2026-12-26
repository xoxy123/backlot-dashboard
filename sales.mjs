// One aggregate per local calendar date. Revenue, profit and monetary targets
// are integer US cents. Dates use UTC day numbers only for DST-safe arithmetic.
const KEY = 'backlot.sales'
const DAY = 86400000
const PERIODS = { week: 'Weekly', month: 'Monthly' }
const METRICS = { revenue: 'Revenue', orders: 'Orders', profit: 'Profit' }
const PAGE_SIZE = 8
const today = () => {
  const now = new Date()
  return dateKey(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY)
}
const dayNo = (date) => Date.parse(date + 'T00:00:00Z') / DAY
const dateKey = (n) => new Date(n * DAY).toISOString().slice(0, 10)
const formatDay = (n, opts = { month: 'short', day: 'numeric' }) =>
  new Date(n * DAY).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
const rangeLabel = ({ start, end }) =>
  start === end
    ? formatDay(start)
    : formatDay(start) +
      ' – ' +
      (dateKey(start).slice(0, 7) === dateKey(end).slice(0, 7)
        ? formatDay(end, { day: 'numeric' })
        : formatDay(end))
const weekStart = (n) => n - ((((n + 3) % 7) + 7) % 7)
function monthStart(n, offset = 0) {
  const d = new Date(n * DAY)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1) / DAY
}
const validDate = (value) =>
  typeof value === 'string' &&
  /^(19|20|21)\d{2}-\d\d-\d\d$/.test(value) &&
  Number.isInteger(dayNo(value)) &&
  dateKey(dayNo(value)) === value
const validAmount = (n) => Number.isSafeInteger(n) && Math.abs(n) <= 9999999999
const valueText = (n, metric) =>
  n == null
    ? '—'
    : metric === 'orders'
      ? n.toLocaleString('en-US')
      : (n / 100).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: n % 100 ? 2 : 0,
        })
const inputText = (n, metric) => (n == null ? '' : metric === 'orders' ? n : (n / 100).toFixed(2))
const percentage = (n) => {
  const rounded = Math.round(Math.abs(n) * 10) / 10
  if (rounded === 0 && n !== 0) return '<0.1%'
  if (rounded === 100 && Math.abs(n) < 100) return '99.9%'
  return rounded.toLocaleString('en-US') + '%'
}

export function parseValue(text, metric) {
  const raw = String(text ?? '').trim()
  const money = metric !== 'orders'
  if (!raw && metric === 'profit') return null
  if (!(money ? /^-?(?:\d+|\d*\.\d{1,2})$/ : /^\d+$/).test(raw)) {
    throw new Error(money ? 'Enter a USD amount with up to two decimals.' : 'Enter a whole number of orders.')
  }
  const value = Math.round(Number(raw) * (money ? 100 : 1))
  if (!validAmount(value)) throw new Error('Enter a smaller amount.')
  if (metric !== 'profit' && value < 0) throw new Error('Only profit can be negative.')
  return value
}
function read() {
  const stored = localStorage.getItem(KEY)
  const state = stored === null ? { rows: [], goal: null } : JSON.parse(stored)
  const ids = new Set(),
    dates = new Set()
  if (!Array.isArray(state.rows)) throw new Error('Invalid sales data')
  for (const row of state.rows) {
    if (
      !validDate(row.date) ||
      !/^[a-f0-9-]{36}$/.test(row.id) ||
      ids.has(row.id) ||
      dates.has(row.date) ||
      !validAmount(row.revenue) ||
      row.revenue < 0 ||
      !validAmount(row.orders) ||
      row.orders < 0 ||
      (row.profit !== null && !validAmount(row.profit))
    )
      throw new Error('Check saved totals')
    ids.add(row.id)
    dates.add(row.date)
  }
  const { goal } = state
  if (
    goal &&
    (!Object.hasOwn(PERIODS, goal.period) ||
      !Object.hasOwn(METRICS, goal.metric) ||
      !validAmount(goal.target) ||
      goal.target <= 0)
  )
    throw new Error('Invalid goal')
  return { state, stored }
}

export function totals(rows, start, end) {
  const first = dateKey(start),
    last = dateKey(end)
  let orders = 0,
    revenue = 0,
    profit = 0,
    days = 0,
    missingProfit = 0
  for (const row of rows) {
    if (row.date < first || row.date > last) continue
    days++
    orders += row.orders
    revenue += row.revenue
    if (row.profit == null) missingProfit++
    else profit += row.profit
  }
  return {
    start,
    end,
    days,
    missingProfit,
    orders: days ? orders : null,
    revenue: days ? revenue : null,
    profit: days && !missingProfit ? profit : null,
  }
}

export function overview() {
  const now = dayNo(today())
  const result = {
    revenue: '—',
    profit: '—',
    orders: '—',
    month: formatDay(now, { month: 'long', year: 'numeric' }),
  }
  try {
    const period = totals(read().state.rows, monthStart(now), now)
    for (const key of Object.keys(METRICS)) result[key] = valueText(period[key], key)
  } catch {
    /* Missing records stay unknown. The ledger exposes storage errors. */
  }
  return result
}

// All bands end on the same weekday or day-of-month. At month ends we use the
// shortest period so a 31-day month never gets three extra days vs February.
export function trendPeriods(rows, date, period) {
  const now = dayNo(date)
  const starts = Array.from({ length: 4 }, (_, i) =>
    period === 'week' ? weekStart(now) - 7 * i : monthStart(now, -i),
  )
  let length = now - starts[0] + 1
  if (period === 'month') length = Math.min(length, ...starts.map((start) => monthStart(start, 1) - start))
  return starts.map((start) => totals(rows, start, start + length - 1))
}

export function change(now, previous) {
  if (now == null || previous == null) return { text: '—', tone: 'missing' }
  const tone = now > previous ? 'up' : now < previous ? 'down' : 'flat'
  if (previous === 0) return { tone, text: now === 0 ? 'Flat' : now > 0 ? 'New' : 'Loss' }
  const percent = ((now - previous) * 100) / Math.abs(previous)
  return { tone, text: (percent < 0 ? '−' : percent > 0 ? '+' : '') + percentage(percent) }
}

// Rounding cumulative shares keeps the subtargets exact, even for whole orders.
export function monthlyWeeks(date, target) {
  const now = dayNo(date),
    first = monthStart(now),
    next = monthStart(now, 1)
  const weeks = []
  const cumulative = (day) => Math.round(((day - first) * target) / (next - first))
  for (let start = first; start < next;) {
    const end = Math.min(weekStart(start) + 6, next - 1)
    weeks.push({
      start,
      end,
      target: cumulative(end + 1) - cumulative(start),
      current: start <= now && now <= end,
    })
    start = end + 1
  }
  return weeks
}
function goalScope(rows, range, now, metric) {
  const actual = totals(rows, range.start, Math.min(now, range.end))[metric]
  return { ...range, actual, percent: actual == null || !range.target ? null : (actual / range.target) * 100 }
}

export function goalProgress(rows, date, goal) {
  const now = dayNo(date),
    { period, metric, target } = goal
  const month = { start: monthStart(now), end: monthStart(now, 1) - 1 }
  const length = month.end - month.start + 1
  month.target = period === 'month' ? target : Math.round((target * length) / 7)
  const weeks = period === 'month' ? monthlyWeeks(date, target) : []
  const week = weeks.find((w) => w.current) || { start: weekStart(now), end: weekStart(now) + 6, target }
  return {
    month: goalScope(rows, month, now, metric),
    week: goalScope(rows, week, now, metric),
    weeks: weeks.map((range) => goalScope(rows, range, now, metric)),
  }
}
const addIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>'

const percentText = (value) => (value == null ? '—' : (value < 0 ? '−' : '') + percentage(value))
const numberInput = (
  key,
  metric,
  value,
) => `<input type="number" name="${key}" ${key !== 'profit' ? 'required' : ''}
 step="${metric === 'orders' ? '1' : '0.01'}" ${metric === 'profit' && key !== 'target' ? '' : 'min="0"'}
 inputmode="${metric === 'orders' ? 'numeric' : 'decimal'}" value="${inputText(value, metric)}" placeholder="${metric === 'orders' ? '0' : '0.00'}">`

function pyramid(periods, metric) {
  const max = Math.max(1, ...periods.map((p) => Math.abs(p[metric] ?? 0)))
  return periods
    .map((period, i) => {
      const value = period[metric]
      const delta = change(value, periods[i + 1]?.[metric])
      const edge = 27 + 21 * i
      const face = `M${120 - edge} 2H${120 + edge}L${120 + edge + 17} 44H${120 - edge - 17}Z`
      const width = (Math.abs(value || 0) / max) * (edge + 17) * 2
      return `<div class="s-tier" data-tone="${delta.tone}">
      <span>${rangeLabel(period)}<small>${formatDay(period.start, { year: 'numeric' })}</small></span>
      <svg viewBox="0 0 240 46" preserveAspectRatio="none" aria-hidden="true">
        <defs><clipPath id="s-mask${i}"><path d="${face}"/></clipPath></defs>
        <path d="${face}" fill="var(--raised)" stroke="#425d52" stroke-linejoin="round"/>
        <g clip-path="url(#s-mask${i})">
          <rect x="${120 - width / 2}" y="2" width="${width}" height="42" fill="${value < 0 ? '#f99884' : i === 0 ? 'var(--gold)' : 'var(--mint)'}"/>
          <path d="M120 2H236V44H120Z" fill="#061711" opacity=".2"/>
        </g>
      </svg>
      <strong>${valueText(value, metric)}</strong>
      <b class="s-change">${delta.text}</b>
    </div>`
    })
    .join('')
}

function goalCard(label, range, metric) {
  const { actual, target, percent } = range
  const percentNumber = Math.max(0, Math.min(100, percent ?? 0))
  return `<div class="s-goal">
    <div><b>${label}</b><small>${rangeLabel(range)}</small></div>
    <strong class="${percent < 0 ? 's-loss' : ''}">${percentText(percent)}</strong>
    <progress max="100" value="${percentNumber}" aria-label="${label} progress"></progress>
    <span>${valueText(actual, metric)} <span class="muted">of ${valueText(target, metric)}${metric === 'orders' ? ' orders' : ''}</span></span>
    <small>${
      !target
        ? 'No target this week'
        : percent == null
          ? 'No complete total yet'
          : actual >= target
            ? 'Goal reached'
            : valueText(target - actual, metric) + ' to go'
    }</small></div>`
}
function goals(rows, date, goal) {
  if (!goal)
    return `<div class="s-empty">
    <p>Choose a revenue, order or profit target. A monthly goal automatically sets weekly targets.</p>
    <button class="btn" data-sale="goal">Set goal</button></div>`
  const { week, month, weeks } = goalProgress(rows, date, goal)
  const { metric, period } = goal
  const monthly = period === 'month'
  return `<div class="s-pair">
    ${goalCard(monthly ? 'Weekly share' : 'Weekly goal', week, metric)}
    ${goalCard(monthly ? 'Monthly goal' : 'Monthly pace', month, metric)}
    </div>
    <small class="s-foot">${
      monthly
        ? 'Weekly targets follow Monday–Sunday, split at the month boundary and weighted by days in this month.'
        : 'Monthly pace is the weekly target multiplied by the days in this month and divided by seven.'
    }</small>
    ${
      monthly
        ? `<details class="s-split"><summary>Weekly breakdown</summary>
    ${weeks
      .map(
        (w) => `<div class="s-week ${w.current ? 's-current' : ''}"><span>${rangeLabel(w)}</span>
      <span>${valueText(w.actual, metric)} / ${valueText(w.target, metric)}</span>
      <b>${percentText(w.percent)}</b></div>`,
      )
      .join('')}</details>`
        : ''
    }`
}
function ledger(rows, page) {
  const subset = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  if (!rows.length)
    return `<p class="muted">No daily totals yet. Add one entry per date, including zero on days without sales.</p>`
  return `<div class="s-table"><table><thead><tr><th>Day</th><th>Revenue</th><th>Orders</th><th>Profit</th><th>Entry</th></tr></thead>
    <tbody>${subset
      .map(
        (row) => `<tr>
      <th scope="row">${formatDay(dayNo(row.date), { month: 'short', day: 'numeric', year: 'numeric' })}</th>
      <td data-name="Revenue">${valueText(row.revenue, 'revenue')}</td>
      <td data-name="Orders">${valueText(row.orders, 'orders')}</td>
      <td data-name="Profit">${valueText(row.profit, 'profit')}</td>
      <td><button data-sale="edit" data-id="${row.id}" aria-label="Edit ${row.date}">Edit</button></td>
    </tr>`,
      )
      .join('')}</tbody></table></div>
    ${
      rows.length > PAGE_SIZE
        ? `<div class="actions s-pages">
    <button class="btn" data-sale="prev" ${page === 0 ? 'disabled' : ''}>Newer</button>
    <small>Page ${page + 1} of ${Math.ceil(rows.length / PAGE_SIZE)}</small>
    <button class="btn" data-sale="next" ${(page + 1) * PAGE_SIZE >= rows.length ? 'disabled' : ''}>Older</button></div>`
        : ''
    }`
}

export function mount(root) {
  const controller = new AbortController()
  const { signal } = controller
  let state,
    stored,
    page = 0,
    metric = 'revenue',
    period = 'week'
  let currentDate = today()
  root.innerHTML = `<div class="heading"><h1>Sales</h1><button class="btn primary" data-sale="add">${addIcon} Log daily totals</button></div>
    <div class="sales"><p class="intro">Manual totals in USD · Saved in this browser only</p>
    <div class="s-status" role="status"></div>
    <div class="s-view"></div>
    <dialog aria-labelledby="s-title"></dialog></div>`
  const $ = (query) => root.querySelector(query)
  const dialog = $('.sales dialog'),
    status = $('.s-status'),
    view = $('.s-view')
  const draw = () => {
    currentDate = today()
    const { rows, goal } = state
    const now = dayNo(currentDate)
    const total = totals(rows, period === 'week' ? weekStart(now) : monthStart(now), now)
    const periods = trendPeriods(rows, currentDate, period)
    const delta = change(periods[0][metric], periods[1][metric])
    const windowDays = periods[0].end - periods[0].start + 1
    page = Math.min(page, Math.max(0, Math.ceil(rows.length / PAGE_SIZE) - 1))
    view.innerHTML = `<div class="between s-head">
      <div><h2>${period === 'week' ? 'This week' : 'This month'} · ${rangeLabel(total)}</h2>
      <small>${total.days} of ${now - total.start + 1} elapsed days logged${total.missingProfit ? ' · Profit missing on ' + total.missingProfit + ' logged day' + (total.missingProfit > 1 ? 's' : '') : ''}</small></div>
      <div role="group" class="styles" aria-label="Sales period">${Object.entries(PERIODS)
        .map(
          ([key, title]) =>
            `<button data-sale="period" data-key="${key}" aria-pressed="${key === period}">${title}</button>`,
        )
        .join('')}</div></div>
      <div class="s-totals" role="group" aria-label="Sales trend metric">${Object.entries(METRICS)
        .map(
          ([key, name]) =>
            `<button class="panel" data-sale="metric" data-key="${key}" aria-pressed="${key === metric}"><span>${name}</span>
        <strong>${valueText(total[key], key)}</strong></button>`,
        )
        .join('')}</div>
      <section class="panel s-block">
        <div class="between s-head"><h2>${METRICS[metric]} trend</h2><small>First ${windowDays} day${windowDays === 1 ? '' : 's'} of each ${period}</small></div>
        <div class="s-trend">
          <div class="s-summary" data-tone="${delta.tone}">
            <strong class="s-change">${delta.text}</strong>
            <b>${delta.tone === 'missing' ? 'No comparison yet' : 'vs. last ' + period}</b>
            <p>${
              delta.tone === 'missing'
                ? 'Log ' +
                  METRICS[metric].toLowerCase() +
                  ' for both ' +
                  rangeLabel(periods[1]) +
                  ' and ' +
                  rangeLabel(periods[0]) +
                  ' to compare.'
                : valueText(periods[1][metric], metric) +
                  ' on ' +
                  rangeLabel(periods[1]) +
                  ' → ' +
                  valueText(periods[0][metric], metric) +
                  ' on ' +
                  rangeLabel(periods[0])
            }</p>
          </div>
          <div class="s-pyramid">${pyramid(periods, metric)}</div>
        </div>
        <small class="s-foot">Newest period on top. Fill shows each ${metric === 'profit' ? 'absolute ' : ''}total relative to the highest. Only logged days count.${period === 'month' && windowDays < now - total.start + 1 ? ' The shortest month limits this comparison.' : ''}${metric === 'profit' ? ' A negative baseline uses its absolute value.' : ''}</small>
      </section>
      <section class="panel s-block">
        <div class="between s-head"><h2>${goal ? METRICS[goal.metric] + ' goals' : 'Goals'}</h2>
        ${goal ? '<button class="btn" data-sale="goal">Edit goal</button>' : ''}</div>
        ${goals(rows, currentDate, goal)}
      </section>
      <section class="panel s-block">
        <div class="between s-head"><h2>Daily totals</h2><small>${rows.length} logged day${rows.length === 1 ? '' : 's'}</small></div>
        ${ledger(rows, page)}
      </section>`
  }
  const load = () => {
    try {
      ;({ state, stored } = read())
      state.rows.sort((a, b) => b.date.localeCompare(a.date))
      draw()
      $('[data-sale="add"]').disabled = false
    } catch {
      $('[data-sale="add"]').disabled = true
      view.textContent =
        'Could not read local sales. Check browser storage and reload. No entries were changed.'
    }
  }
  const commit = (next, message) => {
    if (localStorage.getItem(KEY) !== stored)
      throw new Error('Sales changed in another tab. Cancel and reopen the form before saving.')
    localStorage.setItem(KEY, JSON.stringify(next))
    page = 0
    dialog.close()
    load()
    status.textContent = message
  }
  const form = (title, body, action, submit, extra = '') => {
    dialog.innerHTML = `<form><h2 id="s-title">${title}</h2>${body}
      <p role="alert" class="s-loss"></p><div class="actions">${extra}
      <button class="btn" type="button" data-sale="cancel">Cancel</button>
      <button class="btn primary">${action}</button></div></form>`
    const el = dialog.querySelector('form')
    el.addEventListener('submit', (e) => {
      e.preventDefault()
      try {
        submit(new FormData(el))
      } catch (err) {
        el.querySelector('[role=alert]').textContent =
          err instanceof DOMException ? 'Could not save. Check local browser storage and retry.' : err.message
      }
    })
    if (!dialog.open) dialog.showModal()
  }
  function edit(row) {
    const fields = `<label>Date<input type="date" name="date" value="${row?.date || today()}" min="1900-01-01" max="${today()}" required></label>
      <label>Revenue (USD)${numberInput('revenue', 'revenue', row?.revenue)}</label>
      <label>Orders${numberInput('orders', 'orders', row?.orders)}</label>
      <label>Profit (USD, optional)${numberInput('profit', 'profit', row?.profit)}</label>
      <small>Enter one full day’s totals. Leave profit blank if unknown. Use a minus sign for losses.</small>`
    form(
      row ? 'Edit daily totals' : 'Log daily totals',
      fields,
      row ? 'Save changes' : 'Save totals',
      (fields) => {
        const date = fields.get('date')
        if (!validDate(date) || date > today()) throw new Error('Choose today or an earlier date.')
        if (state.rows.some((item) => item.date === date && item.id !== row?.id))
          throw new Error('That day already exists. Edit its totals in the daily list.')
        const entry = { id: row?.id || crypto.randomUUID(), date }
        for (const key of Object.keys(METRICS)) entry[key] = parseValue(fields.get(key), key)
        commit(
          { ...state, rows: [entry, ...state.rows.filter((item) => item.id !== entry.id)] },
          'Daily totals saved.',
        )
      },
      row
        ? `<button type="button" data-sale="delete" class="s-loss" data-id="${row.id}">Delete day</button>`
        : '',
    )
  }
  function editGoal() {
    const goal = state.goal || { metric, period: 'month' }
    const options = (group, selected) =>
      Object.entries(group)
        .map(
          ([key, label]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`,
        )
        .join('')
    form(
      state.goal ? 'Edit goal' : 'Set goal',
      `<label>Metric<select name="metric">${options(METRICS, goal.metric)}</select></label>
      <label>Repeat<select name="period">${options(PERIODS, goal.period)}</select></label>
      <label class="s-target"></label>
      <small>Monthly goals create weekly targets automatically. This goal repeats until you change it.</small>`,
      'Save goal',
      (fields) => {
        const metric = fields.get('metric'),
          period = fields.get('period')
        const target = parseValue(fields.get('target'), metric)
        if (!target || target < 0) throw new Error('Choose a target greater than zero.')
        commit({ ...state, goal: { metric, period, target } }, 'Goal saved.')
      },
      state.goal ? '<button type="button" data-sale="clear" class="s-loss">Remove goal</button>' : '',
    )
    const select = dialog.querySelector('[name=metric]')
    const setTarget = () => {
      const key = select.value
      dialog.querySelector('.s-target').innerHTML =
        (key === 'orders' ? 'Target orders' : 'Target (USD)') +
        numberInput('target', key, key === goal.metric ? goal.target : null)
    }
    setTarget()
    select.addEventListener('change', setTarget)
  }
  root.addEventListener(
    'click',
    (event) => {
      const button = event.target.closest('[data-sale]')
      if (!button) return
      const { sale, key, id } = button.dataset
      const row = state.rows.find((item) => item.id === id)
      if (sale === 'cancel') return dialog.close()
      if (sale === 'add' || sale === 'edit') return edit(row)
      if (sale === 'goal') return editGoal()
      if (sale === 'clear')
        return form('Remove goal?', '<p>Your daily totals will stay in the ledger.</p>', 'Remove goal', () =>
          commit({ ...state, goal: null }, 'Goal removed.'),
        )
      if (sale === 'delete' && row)
        return form(
          'Delete daily totals?',
          `<p>Remove the entry for ${row.date}? This cannot be undone.</p>`,
          'Delete totals',
          () =>
            commit({ ...state, rows: state.rows.filter((item) => item.id !== id) }, 'Daily totals removed.'),
        )
      if (sale === 'period') period = key
      if (sale === 'metric') metric = key
      if (sale === 'next') page++
      if (sale === 'prev') page--
      status.textContent = ''
      draw()
      if (key) $(`[data-key="${key}"]`)?.focus({ preventScroll: true })
    },
    { signal },
  )
  dialog.addEventListener(
    'close',
    () => {
      if (localStorageChanged()) load()
    },
    { signal },
  )
  function localStorageChanged() {
    try {
      return localStorage.getItem(KEY) !== stored
    } catch {
      return true
    }
  }
  const refresh = () => {
    if (!dialog.open && (currentDate !== today() || localStorageChanged())) load()
  }
  window.addEventListener('storage', refresh, { signal })
  window.addEventListener('focus', refresh, { signal })
  const timer = setInterval(refresh, 60000)
  load()
  return () => {
    controller.abort()
    clearInterval(timer)
    dialog.close()
  }
}

// Send only the totals recorded here. Never include daily rows, IDs, handles or media.
export function farmSnapshot(posted, now = new Date()) {
  const day = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY
  const end = day(now)
  const metrics = {
    company: 'backlot',
    asOf: now.toISOString(),
    source: 'Backlot · daily sales log and confirmed posts',
    period: dateKey(end - 6) + ' – ' + dateKey(end) + ' (local)',
    social: [],
  }
  let rows
  try {
    rows = read().state.rows
  } catch {
    // If browser storage is unavailable, keep the posts handoff usable.
  }
  const current = totals(rows || [], end - 6, end)
  if (current.days) {
    const sales = { count: current.orders, revenue: current.revenue / 100, currency: 'USD' }
    // Compare only when both weeks cover exactly the same logged weekdays.
    const prior = totals(rows, end - 13, end - 7)
    const dates = new Set(rows.map((r) => dayNo(r.date)))
    const matched = Array.from({ length: 7 }, (_, i) => end - i)
      .every((date) => dates.has(date) === dates.has(date - 7))
    if (matched) {
      sales.previousCount = prior.orders
      sales.previousRevenue = prior.revenue / 100
    }
    metrics.sales = sales
    metrics.source += ' · ' + current.days + '/7 sales days logged'
  }
  const platforms = { instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok' }
  for (const [key, platform] of Object.entries(platforms)) {
    let value = 0, previous = 0
    for (const [id, stamp] of Object.entries(posted || {})) {
      const time = Date.parse(stamp)
      if (id.split(':')[1] !== key || !Number.isFinite(time) || time > now.getTime()) continue
      const age = end - day(new Date(time))
      if (age < 7) value++
      else if (age < 14) previous++
    }
    if (value) metrics.social.push({ platform, metric: 'Published posts', value, ...(previous ? { previous } : {}) })
  }
  return { metrics, days: rows ? current.days : null }
}
