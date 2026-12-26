// GitHub Pages adapter. The only network request here is the public clip manifest.
// Keep private imports and routing entirely inside this browser.
import { channels, originals, styles } from './catalog.mjs'

const urls = new Map()
const validHash = (value) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
let connection, manifest

function check(ok, message) {
  if (!ok) throw Error(message)
}

async function publicClips() {
  const response = await fetch('./hashes.json')
  check(response.ok, 'The video manifest is unavailable. Reload to try again.')
  const hashes = await response.json()
  return originals.map((item) => {
    const { id } = item
    check(validHash(hashes[id]), 'Incomplete video manifest. Reload to try again.')
    return {
      ...item,
      hash: hashes[id],
      width: 1080,
      height: 1920,
      seconds: 12,
      style: 'motion',
      src: './media/' + id + '.mp4',
      cover: './media/' + id + '.jpg',
    }
  })
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('backlot-pages-posts', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('records')
      req.result.createObjectStore('media')
    }
    req.onsuccess = () => {
      req.result.onversionchange = () => {
        req.result.close()
        connection = null
      }
      resolve(req.result)
    }
    req.onerror = req.onblocked = () => reject(Error('Enable browser storage and reopen Posts.'))
  })
}

// Read and update the queue and associated media in a single transaction. Tabs
// opened at the same time must not overwrite one another's saved accounts.
async function transaction(mode, store, key, operation) {
  const db = await (connection ??= openDB())
  return new Promise((resolve, reject) => {
    const tx = db.transaction(mode === 'readwrite' ? ['records', 'media'] : store, mode)
    const read = tx.objectStore(store).get(key)
    let result
    tx.oncomplete = () => resolve(result)
    tx.onabort = () =>
      reject(
        Error(
          tx.error?.name === 'QuotaExceededError'
            ? 'Not enough browser storage. Free some space and retry.'
            : 'Could not access local posts. Check browser storage.',
        ),
      )
    read.onsuccess = () => {
      try {
        result = operation(read.result, tx)
      } catch (error) {
        reject(error)
        tx.abort()
      }
    }
  })
}

async function media(id) {
  check(validHash(id), 'Choose an imported clip.')
  return transaction('readonly', 'media', id, (item) => {
    check(item, 'Video missing from this browser. Reload Posts.')
    return item
  })
}
export async function importedFile(id) {
  const { bytes } = await media(id)
  return new File([bytes], 'backlot-' + id + '.mp4', { type: 'video/mp4' })
}

async function hydrate(records, library) {
  const { accounts, posted, clips } = records
  for (const [id, previous] of urls) {
    if (clips.some((c) => c.id === id)) continue
    URL.revokeObjectURL(previous.src)
    URL.revokeObjectURL(previous.cover)
    urls.delete(id)
  }
  const videos = []
  // Load only new imports. Reuse existing blob URLs on account and status edits.
  for (const clip of clips) {
    if (!urls.has(clip.id)) {
      const { bytes, image } = await media(clip.id)
      urls.set(clip.id, {
        src: URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })),
        cover: URL.createObjectURL(new Blob([image], { type: 'image/jpeg' })),
      })
    }
    videos.push({ ...clip, ...urls.get(clip.id) })
  }
  return { accounts, posted, videos: [...videos, ...library], job: null }
}

// Read ISO-BMFF sample descriptions. Browser playback alone would accept
// unrelated formats such as WebM or HEVC on some devices.
function isAvc(bytes) {
  const view = new DataView(bytes)
  const containers = ['moov', 'trak', 'mdia', 'minf', 'stbl', 'stsd']
  function scan(start, end, depth) {
    for (let pos = start; pos + 8 <= end;) {
      let size = view.getUint32(pos),
        header = 8
      const name = String.fromCharCode(...new Uint8Array(bytes, pos + 4, 4))
      if (size === 1) {
        if (pos + 16 > end) return false
        size = Number(view.getBigUint64(pos + 8))
        header = 16
      } else if (!size) size = end - pos
      if (size < header || size > end - pos) return false
      if (depth === containers.length && ['avc1', 'avc3'].includes(name)) return true
      if (
        name === containers[depth] &&
        scan(pos + header + (name === 'stsd' ? 8 : 0), pos + size, depth + 1)
      )
        return true
      pos += size
    }
    return false
  }
  return scan(0, bytes.byteLength, 0)
}

async function preview(file) {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const url = URL.createObjectURL(file)
  let timer
  try {
    await new Promise((resolve, reject) => {
      const fail = () => reject(Error('Could not read this MP4. Check the video and retry.'))
      timer = setTimeout(fail, 18000)
      video.onerror = fail
      video.onloadedmetadata = () => {
        video.currentTime = Math.min(0.05, video.duration / 2) || 0
      }
      video.onseeked = resolve
      video.onloadeddata = resolve
      video.src = url
    })
    const { videoWidth: width, videoHeight: height, duration: seconds } = video
    check(seconds > 0 && seconds <= 180, 'Use a clip up to 3 minutes long.')
    check(
      width > 0 && width <= height && height <= 4320,
      'Choose a square or vertical clip up to 4320 px high.',
    )
    const canvas = document.createElement('canvas')
    canvas.height = Math.min(height, 900)
    canvas.width = Math.max(1, Math.round((canvas.height * width) / height))
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const cover = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
    check(cover, 'Could not extract a cover image.')
    return { width, height, seconds, image: await cover.arrayBuffer() }
  } finally {
    clearTimeout(timer)
    video.onloadedmetadata = video.onseeked = video.onloadeddata = video.onerror = null
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}

async function readImport(file, headers, library) {
  const fields = new Headers(headers)
  const style = fields.get('X-Style'),
    platform = fields.get('X-Channel')
  check(Object.hasOwn(styles, style), 'Choose a content style.')
  check(file instanceof File && /\.mp4$/i.test(file.name), 'Choose an MP4.')
  check(file.size > 0 && file.size <= 250 * 1024 * 1024, 'Choose an MP4 up to 250 MB.')
  const bytes = await file.arrayBuffer()
  check(isAvc(bytes), 'Choose an H.264 MP4.')
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  check(!library.some((item) => item.hash === hash), 'This video is already in Posts.')
  const { image, ...specs } = await preview(file)
  let name
  try {
    name = decodeURIComponent(fields.get('X-Clip-Name') || '')
      .replace(/[\x00-\x1f]/g, '')
      .trim()
      .slice(0, 70)
  } catch {}
  name ||= 'Backlot video'
  const clip = {
    ...specs,
    id: hash,
    hash,
    style,
    custom: true,
    name,
    title: name,
    captions: {},
    pick: Object.hasOwn(channels, platform) ? platform : 'tiktok',
    reason: 'Your preferred starting platform for this video.',
  }
  return { clip, bytes, image }
}

function validAccount(platform, handle) {
  const format = {
    tiktok: /^[a-z0-9_.]{2,24}$/,
    instagram: /^[a-z0-9_.]{1,30}$/,
    youtube: /^[a-z0-9_.-]{3,30}$/,
  }[platform]
  return (
    typeof handle === 'string' &&
    format.test(handle) &&
    /[a-z0-9]/.test(handle) &&
    !handle.endsWith('.') &&
    !(platform === 'youtube' && /^[_.-]|[_.-]$/.test(handle)) &&
    !(platform === 'instagram' && (handle.startsWith('.') || handle.includes('..')))
  )
}

function apply(path, body, upload, records, library, tx) {
  const { accounts, posted, clips } = records
  if (path === 'import') {
    const { clip, bytes, image } = upload
    check(!clips.some((v) => v.id === clip.id), 'This video is already in Posts.')
    tx.objectStore('media').add({ bytes, image }, clip.id)
    clips.unshift(clip)
    return
  }
  const { id, style, platform, handle } = body
  const item = [...clips, ...library].find((v) => v.id === id)
  if (path === 'remove') {
    check(item?.custom, 'Only imported clips can be removed.')
    tx.objectStore('media').delete(id)
    records.clips = clips.filter((v) => v.id !== id)
    return
  }
  check(path === 'account' || path === 'mark', 'Unknown operation.')
  check(typeof platform === 'string' && Object.hasOwn(channels, platform), 'Unknown platform.')
  check(typeof style === 'string' && Object.hasOwn(styles, style), 'Choose a content style.')
  check(
    validAccount(platform, handle),
    'Enter a valid account handle using letters, numbers or permitted punctuation.',
  )
  const group = style + ':' + platform
  const handles = accounts[group] || []
  if (path === 'account') {
    check(['save', 'remove'].includes(body.action), 'Choose a valid account action.')
    accounts[group] = handles.filter((h) => h !== handle)
    if (body.action === 'save') accounts[group].unshift(handle)
    return
  }
  check(
    item?.style === style && handles.includes(handle),
    'Confirm a Backlot account for this style first.',
  )
  check(body.hash === item.hash, 'This video has changed. Reload and review it.')
  check(typeof body.posted === 'boolean', 'Choose a status.')
  const key = [item.hash, platform, handle].join(':')
  if (body.posted) posted[key] = new Date().toISOString()
  else delete posted[key]
}

export async function pagesRequest(path, body, headers = {}) {
  if (path === 'job') return { job: null }
  const library = await (manifest ??= publicClips())
  const upload = path === 'import' ? await readImport(body, headers, library) : null
  const write = path !== 'state'
  const records = await transaction(
    write ? 'readwrite' : 'readonly',
    'records',
    'queue',
    (stored, tx) => {
      const records = stored || { accounts: {}, posted: {}, clips: [] }
      if (write) {
        apply(path, body, upload, records, library, tx)
        tx.objectStore('records').put(records, 'queue')
      }
      return records
    },
  )
  return hydrate(records, library)
}
