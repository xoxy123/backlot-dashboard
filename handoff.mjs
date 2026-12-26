import { channels, styles } from './catalog.mjs'
const mac = 'http://127.0.0.1:4190'
const web = 'https://xoxy123.github.io'
const tag = 'backlot:review'

// A unique tab receives the selected clip. No caption or handle goes into a URL.
// The receiver displays a review dialog. It cannot start the helper by message.
export async function sendClip(body, v, loadFile) {
  const id = crypto.randomUUID()
  const tab = window.open(mac + '/#receive/' + id, '_blank')
  if (!tab) throw Error('Allow the dashboard tab to open or use Manual upload.')
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      removeEventListener('message', receive)
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(
        Error(
          'Mac dashboard unavailable. Start Dashboard.command on this Mac and retry, or use Manual upload.',
        ),
      )
    }, 10000)
    async function receive(event) {
      if (
        event.source !== tab ||
        event.origin !== mac ||
        event.data?.tag !== tag ||
        event.data?.id !== id
      )
        return
      cleanup()
      try {
        const file = v.custom ? await loadFile() : null
        if (v.custom && !file) throw Error('This video is no longer available in this browser.')
        tab.postMessage({ tag, id, body, name: v.name, file }, mac)
        resolve()
      } catch (err) {
        reject(err)
      }
    }
    addEventListener('message', receive)
  })
}

export function initHandoff(review, notice) {
  const match = /^#receive\/([a-f0-9-]{36})$/.exec(location.hash)
  if (!match || !window.opener || location.origin !== mac) return
  history.replaceState(null, '', location.pathname + '#posts')
  const opener = window.opener,
    id = match[1]
  const timer = setTimeout(() => {
    removeEventListener('message', receive)
    notice('No clip received. Retry from Backlot Posts.')
  }, 18000)
  function receive(event) {
    if (
      event.origin !== web ||
      event.source !== opener ||
      event.data?.tag !== tag ||
      event.data?.id !== id
    )
      return
    removeEventListener('message', receive)
    clearTimeout(timer)
    window.opener = null
    const { body, name, file } = event.data
    if (
      !body ||
      typeof name !== 'string' ||
      name.length > 100 ||
      typeof body.style !== 'string' ||
      !Object.hasOwn(styles, body.style) ||
      typeof body.platform !== 'string' ||
      !Object.hasOwn(channels, body.platform) ||
      typeof body.handle !== 'string' ||
      !/^[a-z0-9_.-]{1,30}$/.test(body.handle) ||
      typeof body.hash !== 'string' ||
      !/^[a-f0-9]{64}$/.test(body.hash) ||
      typeof body.caption !== 'string' ||
      body.caption.length > 2000 ||
      typeof body.title !== 'string' ||
      body.title.length > 100 ||
      (file !== null && (!(file instanceof File) || file.size > 250 * 1024 * 1024))
    ) {
      notice('Invalid clip. Check the selection on GitHub Pages.')
      return
    }
    review(body, name, file)
  }
  addEventListener('message', receive)
  opener.postMessage({ tag, id }, web)
}
