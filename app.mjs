import { mountSwitcher } from './switch.mjs'
import { initHandoff, sendClip } from './handoff.mjs'
const hosted = document.documentElement.hasAttribute('data-pages')
const pagesStore = hosted ? await import('./pages-store.mjs') : null
mountSwitcher()
import { mount as sales, overview as salesSnapshot, farmSnapshot } from './sales.mjs'
import { channels, styles } from './catalog.mjs'
import { mount as healthy } from './healthy.mjs'
import { mount as feedback } from './feedback.mjs'

const $ = (q) => document.querySelector(q),
  main = $('#main'),
  modal = $('#modal')
const escape = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const paths = {
  farm: 'M2 11 5 5 12 2 19 5 22 11M4 10v11h16V10M8 21V11h8v10m-8-9 8 9m0-9-8 9M10 7h4',
  sales: 'M4 4v16h17M8 15l4-5 3 2 6-8M16 4h5v5',
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  posts:
    'M4 3h16q1 0 1 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 1-2Zm-1 5h18M8 3 5 8m9-5-3 5m9-5-3 5m-7 4 5 2.5-5 2.5z',
  feedback: 'M4 4h16q1 0 1 2v10q0 2-2 2h-9l-6 4v-4q-2 0-2-2V6q0-2 2-2Zm3 5h9m-9 4h6',
  healthy: 'M20 13c7-9-4-13-8-6C8 0-3 4 4 13l8 8z',
  accounts:
    'M9 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM1 21v-1q0-5 8-5t8 5v1m-1-17c5 1 5 6 0 7m3 5q4 1 4 5',
  plus: 'M12 4v16M4 12h16',
  close: 'M5 5l14 14M19 5 5 19',
  up: 'M5 19 19 5M5 5h14v14',
  copy: 'M9 8h10q2 0 2 2v10q0 1-2 1H9q-1 0-1-1V9q0-1 1-1Zm-6 8V4q0-1 1-1h12',
  check: 'M4 12l5 5L20 6',
  down: 'M6 9l6 6 6-6',
  right: 'm9 6 6 6-6 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  aim: 'M2 12h5m10 0h5M12 2v5m0 10v5m8-10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 12h.1',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V8c0-7 10-7 10 0v2m-5 5v2',
  remove: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  motion: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  human: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM4 21v-1q0-5 8-5t8 5v1',
  play: 'M7 4 20 12 7 20Z',
  pause: 'M8 5v14M16 5v14',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
}
const icon = (name) =>
  `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const logo = (p) =>
  `<svg class="social ${p}" viewBox="0 0 24 24" aria-hidden="true">${
    {
      tiktok:
        '<path fill="#71ede6" transform="translate(-1 .4)" d="M11 2h4q0 5 6 6v4q-4 0-6-2v6a6.5 6.5 0 1 1-7-6v4a2.5 2.5 0 1 0 3 2z"/><path fill="#ff4262" transform="translate(1 1)" d="M11 2h4q0 5 6 6v4q-4 0-6-2v6a6.5 6.5 0 1 1-7-6v4a2.5 2.5 0 1 0 3 2z"/><path fill="white" d="M11 2h4q0 5 6 6v4q-4 0-6-2v6a6.5 6.5 0 1 1-7-6v4a2.5 2.5 0 1 0 3 2z"/>',
      instagram:
        '<g stroke="#ff82a0" stroke-width="2.3" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.6"/></g><circle fill="#ffb55f" cx="17.7" cy="6.3" r="1.35"/>',
      youtube:
        '<rect x="0.5" y="4.1" width="23" height="15.8" rx="4.8" fill="#ff343a"/><path d="M10 8.5v7l6-3.5z" fill="white"/>',
    }[p]
  }</svg>`
const clock = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n) % 60).padStart(2, '0')
const pages = {
  overview: 'Overview',
  posts: 'Posts',
  sales: 'Sales',
  farm: 'Farm',
  feedback: 'Feedback',
  healthy: 'Healthy',
  accounts: 'Accounts',
}
const names = Object.keys(channels)
const get = (k) => {
  try {
    return localStorage.getItem('backlot.' + k)
  } catch {
    return null
  }
}
function save(k, v) {
  try {
    localStorage.setItem('backlot.' + k, v)
  } catch {
    toast('Browser storage unavailable. Save your copy before leaving.')
  }
}
let data,
  view,
  dispose,
  toastTime,
  timer,
  activeId = get('clip'),
  style = get('style') === 'human' ? 'human' : 'motion',
  platform,
  selectedHandle
function toast(message) {
  $('#toast').hidden = false
  $('#toast').textContent = message
  clearTimeout(toastTime)
  toastTime = setTimeout(() => ($('#toast').hidden = true), 3600)
}
async function request(path, body, headers = {}) {
  if (hosted) return pagesStore.pagesRequest(path, body, headers)
  const options = body
    ? {
        method: 'POST',
        headers: { 'X-Backlot': data.token, 'Content-Type': 'application/json', ...headers },
        body: body instanceof File ? body : JSON.stringify(body),
      }
    : {}
  const res = await fetch('/api/' + path, options)
  const result = await res.json()
  if (!res.ok) throw Error(result.error)
  return result
}
async function update(...args) {
  data = await request(...args)
  showJob()
}
const on = (q, fn) => {
  const el = $(q)
  if (el) el.onclick = fn
}
function action(fn) {
  return async (e) => {
    const target = e?.currentTarget
    if (target) target.disabled = true
    try {
      await fn(e)
    } catch (err) {
      if (modal.open) $('#error').textContent = err.message
      else toast(err.message)
    } finally {
      if (target) target.disabled = false
    }
  }
}
function dialog(title, body, submit, fn) {
  modal.innerHTML = `<form><div class="between"><h2 id="dialog-title">${title}</h2><button type="button" class="x" aria-label="Close">${icon('close')}</button></div>${body}<div id="error" role="alert"></div>${submit ? `<div class="actions"><button type="button" class="btn cancel">Cancel</button><button class="btn primary send">${submit}</button></div>` : ''}</form>`
  on('.x', () => modal.close())
  on('#modal .cancel', () => modal.close())
  $('#modal form').onsubmit = async (e) => {
    e.preventDefault()
    if (!fn || $('#modal .send').disabled) return
    $('#modal .send').disabled = true
    $('#error').textContent = ''
    try {
      await fn(new FormData(e.target))
      modal.close()
    } catch (err) {
      $('#error').textContent = err.message
    } finally {
      if ($('#modal .send')) $('#modal .send').disabled = false
    }
  }
  if (!modal.open) modal.showModal()
}
const list = () => data.videos.filter((v) => v.style === style)
const clip = () => list().find((v) => v.id === activeId) || list()[0]
const handles = (s, p) => data.accounts[s + ':' + p] || []
const handle = () =>
  handles(style, platform).includes(selectedHandle) ? selectedHandle : handles(style, platform)[0]
const key = (v, p, h) => [v.hash, p, h].join(':')
const jobBody = () => ({ id: clip().id, hash: clip().hash, platform, style, handle: handle() })
const suggestion = (s, p) => handles(s, p)[0] || styles[s].handle
const fileURL = (v) => v.src || '/download/' + v.id + '.mp4'
const dl = (v) => `<a class="btn" download href="${fileURL(v)}">${icon('download')}Download MP4</a>`
const addBtn = `<button class="btn add">${icon('plus')}Add video</button>`
const top = (title, controls = '') => `<div class="heading"><h1>${title}</h1>${controls}</div>`
function chooseVideo(id, p, h) {
  activeId = id
  platform = p
  selectedHandle = h
  save('clip', id)
  save('style', style)
  if (view === 'posts') posts()
  else location.hash = 'posts'
}
async function copy(text, input) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copied')
  } catch {
    input?.focus()
    input?.select()
    toast('Press ⌘C to copy the selected text.')
  }
}
function showJob() {
  clearTimeout(timer)
  const j = data.job,
    box = $('#job')
  if (!j || (!j.active && (view !== 'posts' || data.posted[j.key] || get('dismiss') === j.key))) {
    box.replaceChildren()
    return
  }
  const label = {
    starting: 'Opening Chrome',
    login: 'Sign in',
    preparing: 'Preparing',
    review: 'Ready for review',
    closed: 'Review ended',
    manual: 'Finish manually',
    error: 'Needs attention',
  }
  const v = data.videos.find((v) => v.id === j.id)
  box.innerHTML = `<div class="jobline"><div><strong>${label[j.stage]} · ${channels[j.platform].name} @${escape(j.handle)}</strong><p>${escape(j.message)}</p></div><div class="actions">${v ? '<button class="btn job-clip">View clip</button>' : ''}${!j.active ? '<button class="dismiss" aria-label="Dismiss">' + icon('close') + '</button>' : ''}</div></div>`
  on('.job-clip', () => {
    style = v.style
    chooseVideo(j.id, j.platform, j.handle)
  })
  on('#job .dismiss', () => {
    save('dismiss', j.key)
    box.replaceChildren()
  })
  if (j.active) timer = setTimeout(poll, 1300)
}
async function poll() {
  try {
    const { job } = await request('job')
    if (JSON.stringify(job) !== JSON.stringify(data.job)) {
      data.job = job
      showJob()
      if (view === 'posts' && clip()) refreshCTA()
    } else if (job?.active) timer = setTimeout(poll, 1600)
  } catch {
    toast('Dashboard disconnected. Reopen Dashboard.command.')
  }
}
function accountDialog(s, p, upload = false) {
  dialog(
    (upload ? 'Post to ' : 'Add ') + channels[p].type,
    `<p>${logo(p)} ${styles[s].name} · ${channels[p].name}</p>
    <label>Backlot account handle<input id="new-handle" name="handle" required placeholder="@${styles[s].handle}" maxlength="31" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <small>@${styles[s].handle} is a suggestion. Enter a handle you control. It will become the first choice for this style on ${channels[p].name}.</small>
    ${upload ? (hosted ? '<p>Choose the Mac helper for automatic preparation or upload the MP4 yourself.</p>' : '<p>Sign in through Chrome. Once the account matches, the helper can upload this video and fill in your copy. You review and publish it yourself.</p>') : ''}`,
    upload
      ? hosted
        ? 'Choose upload method'
        : 'Continue in Chrome ' + icon('up')
      : 'Save account',
    async (form) => {
      const h = form.get('handle').trim().toLowerCase().replace(/^@/, '')
      await update('account', { platform: p, handle: h, style: s, action: 'save' })
      if (view === 'accounts') accounts()
      else {
        selectedHandle = h
        details()
      }
      if (upload) {
        if (hosted) setTimeout(() => prepare().catch((e) => toast(e.message)), 0)
        else await prepare()
      }
    },
  )
  $('#new-handle').focus()
}
function accounts() {
  main.innerHTML =
    top('Accounts') +
    `<p class="intro">The first handle in each list is the recommended destination. Sign in when you post.</p><div class="account-grid">${Object.entries(
      styles,
    )
      .map(
        ([
          s,
          info,
        ]) => `<section class="panel accounts"><h2>${icon(s)}${info.name}</h2><p class="muted">${info.sub}</p>
  ${names
    .map(
      (
        p,
      ) => `<div class="group"><div class="between"><strong>${logo(p)} ${channels[p].type}</strong><button class="add-account" data-s="${s}" data-p="${p}">${icon('plus')}Add</button></div>
  ${
    handles(s, p).length
      ? handles(s, p)
          .map(
            (h, i) =>
              `<div class="account-line"><b>@${escape(h)}</b>${i ? `<button data-manage="save" data-s="${s}" data-p="${p}" data-h="${h}">Make first</button>` : '<small>First choice</small>'}<button aria-label="Remove @${h} from ${channels[p].name}" data-manage="remove" data-s="${s}" data-p="${p}" data-h="${h}">${icon('close')}</button></div>`,
          )
          .join('')
      : `<small>Suggested · @${info.handle}</small>`
  }</div>`,
    )
    .join('')}</section>`,
      )
      .join('')}</div>
  <p class="fine">${icon('lock')} ${hosted ? 'Account handles stay in this browser. Sign in on the platform when posting.' : 'Chrome keeps each account in its own profile on this Mac. Removing a handle here leaves its Chrome session intact.'}</p>`
  main
    .querySelectorAll('.add-account')
    .forEach((b) => (b.onclick = () => accountDialog(b.dataset.s, b.dataset.p)))
  main.querySelectorAll('[data-manage]').forEach(
    (b) =>
      (b.onclick = action(async () => {
        const { s, p, h, manage } = b.dataset
        if (
          manage === 'remove' &&
          !confirm('Remove @' + h + ' from ' + styles[s].name + ' on ' + channels[p].name + '?')
        )
          return
        await update('account', { platform: p, handle: h, style: s, action: manage })
        selectedHandle = null
        accounts()
      })),
  )
}
function importClip() {
  dialog(
    'Add video',
    `<label>Video file<input type="file" accept="video/mp4,.mp4" name="file" required></label>
  <small>Vertical or square H.264 MP4 · up to 3 minutes and 250 MB. A copy stays on this device.</small>
  <label>Video name<input name="name" maxlength="70" placeholder="Use file name"></label>
  <label>Style<select name="style">${Object.entries(styles).map(([k, s]) => `<option value="${k}" ${style === k ? 'selected' : ''}>${s.name} · ${s.sub}</option>`)}</select></label>
  <label>Start on<select name="platform">${names.map((p) => `<option value="${p}">${channels[p].type}</option>`).join('')}</select></label>
  <p class="fine" id="preview-account"></p>`,
    'Add to queue',
    async (form) => {
      const file = form.get('file'),
        s = form.get('style'),
        p = form.get('platform')
      const name = form.get('name').trim() || file.name.replace(/\.mp4$/i, '')
      $('#error').textContent = 'Reading video and preparing cover…'
      await update('import', file, {
        'Content-Type': 'video/mp4',
        'X-Clip-Name': encodeURIComponent(name),
        'X-Style': s,
        'X-Channel': p,
      })
      style = s
      chooseVideo(data.videos[0].id, p)
      toast('Video added')
    },
  )
  function preview() {
    const s = $('[name=style]').value,
      p = $('[name=platform]').value
    $('#preview-account').textContent =
      (handles(s, p).length ? 'First choice' : 'Suggested') + ' · @' + suggestion(s, p)
  }
  $('#modal form').onchange = preview
  preview()
}
function promptDemo() {
  const brief =
    'Vertical 9:16, 12 seconds. An adult coach in a backyard holds a roll of black batting cage netting close to the lens, then uses a tape measure to mark the frame footprint on grass. Natural afternoon light, handheld close-ups. Cut from the net to a wide view of the measured area. No on-camera testimonials, logos, prices, music or graphics. End on the tape at ground level. Use only approved product reference material.'
  dialog(
    'Higgsfield demo',
    `<p>Open on the net in hand. Show why the frame needs more space.</p><label>Production prompt<textarea rows="6" readonly>${brief}</textarea></label><small>Check product details and any required AI disclosures before posting. Export an MP4, then choose Add video → Human demos.</small>
  <div class="actions"><button class="btn" id="copy-prompt" type="button">Copy prompt</button><a class="btn primary" href="https://higgsfield.ai/" target="_blank" rel="noreferrer">Higgsfield ${icon('up')}</a></div>`,
  )
  on('#copy-prompt', () => copy(brief, $('#modal textarea')))
}

function posts() {
  const v = clip()
  if (v) {
    activeId = v.id
    platform = platform || v.pick
  }
  const toggle = `<div class="styles" aria-label="Video styles" role="group">${Object.entries(
    styles,
  )
    .map(
      ([k, s]) =>
        `<button data-style="${k}" aria-pressed="${style === k}">${icon(k)}${s.name}</button>`,
    )
    .join('')}</div>`
  main.innerHTML =
    top('Posts', `<div class="toolbar">${toggle}${addBtn}</div>`) +
    (v
      ? `<div class="workspace">
    <section class="queue"><div class="between"><h2>Video queue</h2><span class="count">${list().length}</span></div>
    <div class="items">${list()
      .map((item) => {
        const done = names.filter((p) =>
          handles(style, p).some((h) => data.posted[key(item, p, h)]),
        ).length
        return `<button class="item" data-video="${item.id}" aria-pressed="${v.id === item.id}">
      <span class="thumb"><img alt="" src="${escape(item.cover || './media/' + item.id + '.jpg')}"><span>${clock(item.seconds)}</span></span>
      <span class="row-text"><b>${escape(item.name)}</b><span>${logo(item.pick)}${channels[item.pick].type}</span>${done ? `<small>${icon('check')}Posted on ${done} of 3</small>` : ''}</span>${icon('right')}</button>`
      })
      .join('')}</div>
      ${style === 'human' ? '<button class="btn brief">Higgsfield brief ' + icon('up') + '</button>' : ''}
    </section>
    <section class="preview" aria-label="Video preview">
      <div class="player">
      <video playsinline preload="metadata" aria-label="${escape(v.name)}" poster="${escape(v.cover || './media/' + v.id + '.jpg')}" src="${escape(v.src || './media/' + v.id + '.mp4')}"></video>
      <button class="big-play" aria-label="Play video">${icon('play')}</button>
      <div class="controls">
        <input type="range" step="0.05" min="0" max="${v.seconds}" value="0" aria-label="Video position">
        <div class="bar"><button class="playback" aria-label="Play">${icon('play')}</button><span class="time">0:00 / ${clock(v.seconds)}</span>${v.custom ? `<button class="volume" aria-label="Mute">${icon('sound')}</button>` : ''}
        <button class="expand-video" aria-label="Full screen">${icon('expand')}</button></div>
      </div></div>
      <div class="meta"><span>${v.width} × ${v.height} &nbsp;·&nbsp; MP4</span><span>${v.custom ? `<button id="remove" title="Remove imported clip" aria-label="Remove imported clip">${icon('remove')}</button>` : ''}<a download href="${fileURL(v)}" title="Download MP4" aria-label="Download MP4">${icon('download')}</a></span></div>
    </section>
    <section class="panel details" aria-label="Post details"></section></div>`
      : `<section class="panel empty"><div class="demo-art">${icon('human')}</div><h2>Start with a product in hand</h2><p>Import a filmed demo or use the Higgsfield brief to create one. Your human demos have their own posting accounts.</p><div class="actions"><button class="btn primary brief">Higgsfield brief ${icon('up')}</button><a class="btn" href="#accounts">Set up accounts</a></div></section>`)
  on('.add', importClip)
  on('.brief', promptDemo)
  main.querySelectorAll('[data-style]').forEach(
    (b) =>
      (b.onclick = () => {
        style = b.dataset.style
        chooseVideo(list()[0]?.id || '')
      }),
  )
  main
    .querySelectorAll('[data-video]')
    .forEach((b) => (b.onclick = () => chooseVideo(b.dataset.video)))
  if (!v) return
  if (innerWidth <= 940)
    $('.item[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' })
  on(
    '#remove',
    action(async () => {
      if (
        !confirm(
          'Remove this copy from the queue? The original file and posting history will stay.',
        )
      )
        return
      await update('remove', { id: v.id })
      chooseVideo(list()[0]?.id || '')
    }),
  )
  player()
  details()
}
function player() {
  const video = $('.player video'),
    box = $('.player'),
    slider = $('.player input')
  const toggle = action(async () => {
    if (video.paused) await video.play()
    else video.pause()
  })
  on('.player video', toggle)
  on('.big-play', toggle)
  on('.playback', toggle)
  const sync = () => {
    if (!video.isConnected) return
    $('.big-play').hidden = !video.paused
    $('.playback').innerHTML = icon(video.paused ? 'play' : 'pause')
    $('.playback').setAttribute('aria-label', video.paused ? 'Play' : 'Pause')
    if (Number.isFinite(video.duration)) slider.max = video.duration
    slider.value = video.currentTime
    $('.time').textContent = clock(video.currentTime) + ' / ' + clock(Number(slider.max))
  }
  for (const ev of ['timeupdate', 'loadedmetadata', 'pause', 'play', 'ended'])
    video.addEventListener(ev, sync)
  slider.oninput = () => (video.currentTime = Number(slider.value))
  on('.volume', () => {
    video.muted = !video.muted
    $('.volume').innerHTML = icon(video.muted ? 'mute' : 'sound')
    $('.volume').setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute')
  })
  on(
    '.expand-video',
    action(async () => {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (box.requestFullscreen) await box.requestFullscreen()
      else video.webkitEnterFullscreen()
    }),
  )
}
function details() {
  const v = clip(),
    c = channels[platform],
    h = handle(),
    available = handles(style, platform)
  const id = v.hash + '.' + platform
  const youtube = platform === 'youtube'
  const intro =
    style === 'human'
      ? 'What would you check before putting a batting cage in your backyard?'
      : 'Would a batting cage fit in your yard?'
  const tags = {
    tiktok: '#BackyardBaseball #BattingCage',
    instagram: '#BaseballParents #Softball #BackyardBaseball',
    youtube: '#Shorts',
  }
  const saved = get('copy.' + id) ?? v.captions[platform] ?? intro + '\n\n' + tags[platform]
  const first = platform === v.pick
  $('.details').innerHTML = `<h2>Post details</h2>
    <div class="dest" role="group" aria-label="Platform">${names.map((p) => `<button data-platform="${p}" aria-pressed="${platform === p}">${logo(p)}${channels[p].name}${data.posted[key(v, p, handles(style, p)[0])] ? icon('check') : ''}</button>`).join('')}</div>
    <div class="suggest">${icon('aim')}<span><b>${first ? 'Start on ' + c.type : channels[v.pick].type + ' first'}</b> · ${escape(v.reason)}</span></div>
    <button id="account"><span class="avatar"><img src="./ball.svg" width="33" height="23" alt=""></span>
      <span><small>${h ? 'Posting account' : 'Suggested account'}</small><b>@${escape(h || styles[style].handle)}</b></span>${icon('down')}</button>
    ${youtube ? `<div class="between"><label for="title">Shorts title</label><button class="text" id="copy-title">${icon('copy')} Copy</button></div><input id="title" maxlength="100" value="${escape(get('title.' + id) ?? v.title)}">` : ''}
    <div class="between"><label for="copy">${youtube ? 'Description' : 'Caption'}</label><button class="text" id="copy-caption">${icon('copy')} Copy</button></div>
    <div class="copy-field"><textarea id="copy" maxlength="2000" placeholder="Write your ${c.name} caption…" rows="${youtube ? 3 : 5}">${escape(saved)}</textarea><small id="length"></small></div>
    <div id="cta"></div>
    <div class="between extra"><button id="manual">Manual upload</button><button id="mark">Mark as posted</button></div>`
  main.querySelectorAll('[data-platform]').forEach(
    (b) =>
      (b.onclick = () => {
        platform = b.dataset.platform
        selectedHandle = null
        details()
      }),
  )
  on('#account', () => {
    if (!available.length) return accountDialog(style, platform)
    dialog(
      'Post on ' + c.name,
      `<p class="muted">${styles[style].name}</p><div class="chooser">${available.map((a, i) => `<button type="button" data-h="${a}" class="btn">${logo(platform)} @${a} ${i === 0 ? ' · First choice' : ''} ${h === a ? icon('check') : ''}</button>`).join('')}<button class="btn new" type="button">${icon('plus')}Add another account</button></div>`,
    )
    modal.querySelectorAll('[data-h]').forEach(
      (b) =>
        (b.onclick = () => {
          selectedHandle = b.dataset.h
          modal.close()
          details()
        }),
    )
    on('#modal .new', () => accountDialog(style, platform))
  })
  const copyField = $('#copy')
  const count = () => ($('#length').textContent = copyField.value.length + ' / 2,000')
  count()
  copyField.oninput = () => {
    save('copy.' + id, copyField.value)
    count()
  }
  if (youtube) $('#title').oninput = () => save('title.' + id, $('#title').value)
  on('#copy-caption', () => copy(copyField.value, copyField))
  on('#copy-title', () => copy($('#title').value, $('#title')))
  on('#manual', () => {
    dialog(
      'Upload manually',
      `<p>${logo(platform)} ${c.type} · ${h ? '@' + escape(h) : 'Check your Backlot account'}</p><p>${c.steps}</p>
    <label>${youtube ? 'Description' : 'Caption'}<textarea readonly rows="3" id="manual-copy">${escape(copyField.value)}</textarea></label><div class="actions"><button type="button" id="manual-clipboard" class="btn">Copy caption</button>${dl(v)}<a class="btn primary" href="${c.url}" target="_blank" rel="noreferrer">Open ${c.name} ${icon('up')}</a></div><small>If Chrome already uploaded the file, finish there to avoid a duplicate.</small>`,
    )
    on('#manual-clipboard', async () => {
      try {
        await navigator.clipboard.writeText(copyField.value)
        $('#manual-clipboard').textContent = 'Copied'
      } catch {
        $('#manual-copy').select()
        $('#manual-clipboard').textContent = 'Press ⌘C'
      }
    })
  })
  on('#mark', () => {
    if (!h) return accountDialog(style, platform)
    const done = data.posted[key(v, platform, h)]
    dialog(
      done ? 'Undo posted status?' : 'Already published?',
      `<p>${escape(v.name)} · ${c.type} · @${escape(h)}</p><p>${done ? 'This changes the dashboard record only.' : 'Confirm that you published this clip on this account. This only updates your local record.'}</p>`,
      done ? 'Undo status' : 'Mark as posted',
      async () => {
        await update('mark', { ...jobBody(), posted: !done })
        posts()
      },
    )
  })
  refreshCTA()
}
function refreshCTA() {
  const { job } = data,
    v = clip(),
    c = channels[platform]
  const done = data.posted[key(v, platform, handle())]
  $('#cta').innerHTML =
    `<button id="post" class="btn primary" ${done || job?.active ? 'disabled' : ''}>${done ? icon('check') + 'Marked as posted' : job?.active ? 'Chrome window open' : 'Post to ' + c.name + ' ' + icon('up')}</button>
  <small>${done ? 'Recorded ' + new Date(done).toLocaleDateString() : job?.active ? 'Finish in Chrome and close that window to post again.' : hosted ? 'Use the Mac helper or upload manually. You publish.' : 'Chrome prepares the upload. You review and publish.'}</small>`
  $('#mark').textContent = done ? 'Undo posted status' : 'Mark as posted'
  $('#mark').disabled = Boolean(
    job?.active && ['login', 'starting', 'preparing'].includes(job.stage),
  )
  on(
    '#post',
    action(() => (handle() ? prepare() : accountDialog(style, platform, true))),
  )
}
async function prepare() {
  const body = {
    ...jobBody(),
    caption: $('#copy').value,
    title: $('#title')?.value ?? clip().title,
  }
  if (
    data.job?.key === key(clip(), platform, handle()) &&
    ['closed', 'manual'].includes(data.job.stage) &&
    !confirm('Check Chrome for a previous upload before opening another. Continue?')
  )
    return
  save('dismiss', '')
  $('.player video').pause()
  if (hosted) {
    const v = clip()
    const c = channels[body.platform]
    dialog(
      'Post to ' + c.name,
      `<p>${logo(body.platform)} @${escape(body.handle)} · ${escape(v.name)}</p>
      <p>Open <b>Backlot Dashboard.command</b> on your Mac to use Chrome. Review the clip there before the helper starts.</p>
      <button type="button" id="mac-helper" class="btn primary">Prepare on this Mac ${icon('up')}</button>
      <p class="muted">On another device? Download the MP4, copy your caption and open ${c.name}.</p>
      <button type="button" id="by-hand" class="btn">Manual upload</button>`,
    )
    on(
      '#mac-helper',
      action(async () => {
        await sendClip(body, v, () => pagesStore.importedFile(v.id))
        modal.close()
        toast('Review the video in the Mac dashboard.')
      }),
    )
    on('#by-hand', () => $('#manual').click())
    return
  }
  await update('prepare', body)
  if (view === 'posts') refreshCTA()
  $('#job').scrollIntoView({ block: 'nearest' })
}
function farm() {
  const origin = 'https://shredbound-dashboard.gabriel-erikss137086.chatgpt.site'
  if (!main.querySelector('iframe.farm-chat')) {
    main.innerHTML = `<iframe class="farm-chat" title="Backlot Farm" referrerpolicy="no-referrer"></iframe>
      <details class="farm-summary"><summary>Backlot totals</summary><div></div></details>`
  }
  const frame = main.querySelector('iframe.farm-chat')
  const totals = main.querySelector('.farm-summary div')
  function refresh() {
    const { metrics, days } = farmSnapshot(data.posted)
    const { sales, social, period } = metrics
    const fragment = sales || social.length ? '#metrics=' + encodeURIComponent(JSON.stringify(metrics)) : ''
    const share = fragment && fragment.length < 3500
    if (!frame.hasAttribute('src')) {
      frame.src = origin + '/farm/?company=backlot' + (share ? fragment : '')
    } else if (share) {
      frame.contentWindow.postMessage({ type: 'farm-metrics', data: metrics }, origin)
    }
    const usd = sales?.revenue.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
    const coverage = days === null ? 'Check the sales log in this browser.' :
      days ? days + ' of 7 days logged. Only matching weekdays are compared.' : 'No sales totals logged for these dates.'
    const posts = social.map((s) => s.platform + ' · ' + s.value).join(' &nbsp; / &nbsp; ')
    totals.innerHTML = `<div class="sales-head between"><h2>Backlot · ${period}</h2></div>
      <div class="stats">
        <div class="panel"><strong>${usd ?? '—'}</strong>Revenue · USD</div>
        <div class="panel"><strong>${sales?.count ?? '—'}</strong>Orders</div>
        <div class="panel"><strong>${social.length ? social.reduce((n, s) => n + s.value, 0) : '—'}</strong>Confirmed posts</div>
      </div>
      <section class="panel accounts">
        <p class="overview-text">${coverage}</p>
        <p class="overview-text">${posts || 'No posts marked as published for these dates.'}</p>
        <p class="muted">${share ? 'Farm receives these totals and available comparisons for the previous week.' : 'No totals sent to Farm.'} Daily rows and handles stay here.</p>
      </section>`
  }
  refresh()
  window.addEventListener('focus', refresh)
  dispose = () => window.removeEventListener('focus', refresh)
}
function overview() {
  const month = salesSnapshot()
  const history = Object.entries(data.posted).sort((a, b) => b[1].localeCompare(a[1]))
  main.innerHTML =
    top('Overview', '<a class="btn primary" href="#posts">Open Posts ' + icon('right') + '</a>') +
    `
    <div class="sales-head between"><h2>Sales · ${month.month}</h2><a class="text" href="#sales">Goals and trends ${icon('right')}</a></div>
    <div class="stats"><div class="panel"><strong>${month.revenue}</strong>Revenue</div><div class="panel"><strong>${month.orders}</strong>Orders</div><div class="panel"><strong>${month.profit}</strong>Profit</div></div>
    <div class="sales-head between"><h2>Posts</h2><a class="text" href="#accounts">Manage accounts ${icon('right')}</a></div>
    <div class="stats">${[
      [data.videos.length, 'Videos'],
      [
        new Set(
          Object.entries(data.accounts).flatMap(([k, hs]) =>
            hs.map((h) => k.split(':')[1] + ':' + h),
          ),
        ).size,
        'Saved accounts',
      ],
      [history.length, 'Marked as posted'],
    ]
      .map(([n, t]) => `<div class="panel"><strong>${n}</strong>${t}</div>`)
      .join('')}</div>
    <div class="account-grid"><section class="panel accounts"><h2>Backlot Batting Co.</h2><p class="muted">Texas · Backyard batting cages</p>${$('#workspace-description').innerHTML}</section>
    <section class="panel accounts"><h2>Posting history</h2>${
      history.length
        ? history
            .map(([k, at]) => {
              const [hash, p, h] = k.split(':'),
                item = data.videos.find((v) => v.hash === hash)
              return `<div class="group"><strong>${logo(p)} ${escape(item?.name || 'Removed clip')}</strong><small>@${escape(h)} · ${new Date(at).toLocaleString()}</small></div>`
            })
            .join('')
        : '<p class="overview-text muted">After publishing on a platform, choose “Mark as posted” in Posts to record it here.</p>'
    }</section></div>`
}
function render() {
  if (location.hash === '#main') {
    main.focus()
    return
  }
  view = Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'posts'
  document.title = pages[view] + ' · Backlot Dashboard'
  dispose?.()
  dispose = null
  modal.close()
  showJob()
  $('#toast').hidden = true
  $('#nav').innerHTML = Object.entries(pages)
    .map(
      ([k, title]) =>
        `<a href="#${k}" ${view === k ? 'aria-current="page"' : ''}>${icon(k)}${title}</a>`,
    )
    .join('')
  if (view === 'sales') {
    main.replaceChildren()
    dispose = sales(main)
  } else if (view === 'feedback' || view === 'healthy') {
    main.replaceChildren()
    dispose = (view === 'healthy' ? healthy : feedback)(main)
  } else ({ overview, posts, accounts, farm })[view]()
  scrollTo(0, 0)
}
try {
  data = await request('state')
  if (!data.videos.some((v) => v.id === activeId)) activeId = null
  window.onhashchange = render
  $('.skip').onclick = (e) => {
    e.preventDefault()
    main.focus()
  }
  render()
} catch (err) {
  main.textContent = 'Unable to load the dashboard. ' + err.message
}

if (!hosted && data)
  initHandoff((body, name, file) => {
    const { platform: p, style: s, handle: h, hash } = body
    const existing = data.videos.find((v) => v.hash === hash)
    if (!existing && !file)
      return toast('Clip missing or changed. Refresh both dashboards before trying again.')
    if (existing && existing.style !== s)
      return toast('This video belongs to a different style here. Check the local queue.')
    const known = handles(s, p).includes(h)
    dialog(
      'Review from GitHub Pages',
      `<p>${logo(p)} ${channels[p].type} · @${escape(h)}</p>
     <p><b>${escape(existing?.name || name)}</b> · ${styles[s].name}</p>
     <p>${escape(body.caption)}</p>
     <small>${!existing ? 'Save this imported video on this Mac. ' : ''}${!known ? 'Add this handle as the first choice for this style. ' : ''}Load the selected copy for review. Click Post separately to open Chrome.</small>`,
      'Load for review',
      async () => {
        if (!existing) {
          const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
          if (
            Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, '0')).join('') !==
            hash
          )
            throw Error('This clip changed. Select it again.')
          await update('import', file, {
            'Content-Type': 'video/mp4',
            'X-Clip-Name': encodeURIComponent(name),
            'X-Style': s,
            'X-Channel': p,
          })
        }
        if (!known) await update('account', { platform: p, handle: h, style: s, action: 'save' })
        const v = data.videos.find((v) => v.hash === hash)
        if (!v) throw Error('Selected clip missing. Reload and retry.')
        style = s
        chooseVideo(v.id, p, h)
        $('#copy').value = body.caption
        $('#copy').dispatchEvent(new Event('input'))
        if ($('#title')) {
          $('#title').value = body.title
          $('#title').dispatchEvent(new Event('input'))
        }
      },
    )
  }, toast)
