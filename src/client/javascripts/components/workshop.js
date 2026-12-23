import { fillPlaceholders } from '../../../config/nunjucks/filters/fill-placeholders.js'

/** Where the notes are kept in the reader's browser: today's key, so their notes carry over. */
export const WORKSHOP_KEY = 'innovation-pack-workshop-v1'

// The longest share link offered, and the longest encoded snapshot read, as today
const SHARE_LINK_LIMIT = 16000
const SNAPSHOT_LIMIT = 200000

// The text file's name and lines come from the page's copy
const DOWNLOAD_TYPE = 'text/plain;charset=utf-8'

export const emptyWorkshop = () => ({
  version: 1,
  title: '',
  facilitator: '',
  notes: {}
})

/**
 * A workshop from a share link or the browser's storage, which are untrusted: only today's small
 * format is accepted, with notes only for the ideas on the page (`ideas`, their numbers as text).
 */
export function parseWorkshop(value, ideas) {
  if (!value || typeof value !== 'object') throw new Error('Invalid workshop')
  const { version, title, facilitator, notes } = value
  if (
    version !== 1 ||
    typeof title !== 'string' ||
    title.length > 160 ||
    typeof facilitator !== 'string' ||
    facilitator.length > 160 ||
    !notes ||
    typeof notes !== 'object' ||
    Array.isArray(notes)
  ) {
    throw new Error('Invalid workshop')
  }

  const kept = {}
  for (const [idea, note] of Object.entries(notes)) {
    if (!ideas.has(idea) || typeof note !== 'string' || note.length > 5000) {
      throw new Error('Invalid note')
    }
    kept[idea] = note
  }
  return { version: 1, title, facilitator, notes: kept }
}

/** A workshop as the base64url text of its JSON, as today's share links hold it. */
export function encodeWorkshop(workshop, ideas) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(parseWorkshop(workshop, ideas))
  )
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

/** The workshop a share link holds, refusing anything but today's format. */
export function decodeWorkshop(encoded, ideas) {
  if (encoded.length > SNAPSHOT_LIMIT) throw new Error('Workshop is too large')
  const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'))
  const text = new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0))
  )
  return parseWorkshop(JSON.parse(text), ideas)
}

/** Whether the page is being previewed on this computer, where a share link only works here. */
const onThisComputer = () =>
  ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)

/**
 * Workshop notes (spec 003, FR-013): a note against each idea, kept only in the reader's browser,
 * with a read-only share link, a text file of the notes, and a copy of a shared snapshot to edit.
 * The page's copy is on the root as data-text-* attributes; each part the module changes is
 * marked data-workshop-part.
 */
export function workshop(root) {
  const text = Object.fromEntries(
    Object.entries(root.dataset)
      .filter(([name]) => name.startsWith('text'))
      .map(([name, value]) => [name[4].toLowerCase() + name.slice(5), value])
  )
  const part = (name) => root.querySelector(`[data-workshop-part="${name}"]`)
  const status = part('status')
  const share = part('share')
  const shareLink = share.querySelector('input')
  const rows = [...root.querySelectorAll('[data-workshop-idea]')].map(
    (row) => ({
      idea: row.dataset.workshopIdea,
      title: row.dataset.workshopTitle,
      note: row.querySelector('textarea')
    })
  )
  const ideas = new Set(rows.map(({ idea }) => idea))

  let notes = emptyWorkshop()
  let ready = false
  let shared = false

  function show() {
    part('save').hidden = shared
    for (const name of ['save', 'share-link', 'download']) {
      part(name).disabled = !ready
    }
    part('save-copy').hidden = !(shared && ready)
    part('open').hidden = !(shared || !ready)

    for (const { idea, note } of rows) {
      const previous = note.nextElementSibling
      if (previous?.classList.contains('workshop-snapshot')) previous.remove()
      note.hidden = shared
      note.disabled = !ready
      note.value = notes.notes[idea] ?? ''
      if (shared) {
        const snapshot = document.createElement('p')
        snapshot.className = 'workshop-snapshot'
        snapshot.textContent = notes.notes[idea] || text.noNotesCaptured
        note.after(snapshot)
      }
    }
  }

  function save(next) {
    notes = next
    share.hidden = true
    try {
      // Saved on each edit, so the last keystroke before leaving the page is kept
      window.localStorage.setItem(WORKSHOP_KEY, JSON.stringify(next))
      status.textContent = text.statusSaved
    } catch {
      status.textContent = text.statusSavingUnavailable
    }
  }

  async function copyShareLink() {
    const link = `${window.location.origin}/workshop#notes=${encodeWorkshop(notes, ideas)}`
    if (link.length > SHARE_LINK_LIMIT) {
      status.textContent = text.statusShareTooLong
      return
    }
    shareLink.value = link
    share.hidden = false
    try {
      await navigator.clipboard.writeText(link)
      status.textContent = onThisComputer()
        ? text.statusPreviewLinkCopied
        : text.statusSnapshotLinkCopied
    } catch {
      status.textContent = text.statusCopyManually
    }
  }

  function download() {
    const lines = [
      notes.title || text.downloadDefaultTitle,
      notes.facilitator
        ? fillPlaceholders(text.downloadFacilitatorLine, {
            facilitator: notes.facilitator
          })
        : '',
      '',
      ...rows
        .filter(({ idea }) => notes.notes[idea]?.trim())
        .flatMap(({ idea, title }) => [
          fillPlaceholders(text.downloadExperimentLine, {
            experimentNumber: idea.padStart(2, '0'),
            experimentTitle: title
          }),
          notes.notes[idea],
          ''
        ])
    ]
    const address = URL.createObjectURL(
      new Blob([lines.join('\n')], { type: DOWNLOAD_TYPE })
    )
    const link = document.createElement('a')
    link.href = address
    link.download = text.downloadFileName
    link.click()
    setTimeout(() => URL.revokeObjectURL(address), 1000)
  }

  function saveCopy() {
    if (!window.confirm(text.confirmReplaceWithSnapshot)) return
    save(notes)
    shared = false
    window.history.replaceState(null, '', window.location.pathname)
    show()
  }

  for (const { idea, note } of rows) {
    note.addEventListener('input', () =>
      save({ ...notes, notes: { ...notes.notes, [idea]: note.value } })
    )
  }
  part('save').addEventListener('click', () => save(notes))
  part('share-link').addEventListener('click', copyShareLink)
  part('download').addEventListener('click', download)
  part('save-copy').addEventListener('click', saveCopy)
  shareLink.addEventListener('focus', () => shareLink.select())

  // A shared snapshot is shown read-only, and never overwrites the reader's own notes
  const snapshot = new URLSearchParams(window.location.hash.slice(1)).get(
    'notes'
  )
  try {
    if (snapshot !== null) {
      shared = true
      notes = decodeWorkshop(snapshot, ideas)
      status.textContent = text.statusSharedSnapshot
    } else {
      const saved = window.localStorage.getItem(WORKSHOP_KEY)
      if (saved) notes = parseWorkshop(JSON.parse(saved), ideas)
      status.textContent = saved ? text.statusRestored : text.statusAutoSave
    }
    ready = true
  } catch {
    status.textContent = text.statusLoadFailed
  }
  show()
}
