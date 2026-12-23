// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import {
  WORKSHOP_KEY,
  decodeWorkshop,
  emptyWorkshop,
  encodeWorkshop,
  parseWorkshop,
  workshop
} from './workshop.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

// The ideas a made-up workshop page has notes for
const ideas = new Set(Array.from({ length: 29 }, (_, i) => String(i + 1)))

// Today's tests of the workshop's format (tests/workshop.test.mjs), with notes for made-up ideas
describe('the workshop format', () => {
  test('snapshots keep Unicode, line breaks and stakeholder text', () => {
    const notes = {
      ...emptyWorkshop(),
      title: 'Made up — discussion',
      facilitator: 'Zoë',
      notes: {
        1: 'Could this work? 🌱\nA second thought',
        29: '<script>plain text</script>'
      }
    }
    expect(decodeWorkshop(encodeWorkshop(notes, ideas), ideas)).toEqual(notes)
  })

  test('refuses malformed snapshots, unknown ideas and oversized notes', () => {
    for (const value of [
      null,
      {},
      { ...emptyWorkshop(), version: 2 },
      { ...emptyWorkshop(), notes: { 30: 'unknown' } },
      { ...emptyWorkshop(), notes: { 1: 'a'.repeat(5001) } },
      { ...emptyWorkshop(), notes: [] }
    ]) {
      expect(() => parseWorkshop(value, ideas)).toThrow()
    }
    expect(() => decodeWorkshop('not-a-snapshot', ideas)).toThrow()
    expect(() => decodeWorkshop('a'.repeat(200001), ideas)).toThrow()
  })

  test('refuses a title or facilitator over 160 characters', () => {
    expect(() =>
      parseWorkshop({ ...emptyWorkshop(), title: 'a'.repeat(161) }, ideas)
    ).toThrow()
    expect(() =>
      parseWorkshop({ ...emptyWorkshop(), facilitator: 'a'.repeat(161) }, ideas)
    ).toThrow()
  })

  test('accepts notes only for the ideas the page has', () => {
    expect(() =>
      parseWorkshop(
        { ...emptyWorkshop(), notes: { 2: 'Made up' } },
        new Set(['1'])
      )
    ).toThrow('Invalid note')
  })
})

// Made-up copy, as the page gives it to the module
const copy = {
  'status-shared-snapshot': 'Made-up snapshot',
  'status-restored': 'Made-up restored',
  'status-auto-save': 'Made-up auto save',
  'status-load-failed': 'Made-up load failed',
  'status-saved': 'Made-up saved',
  'status-saving-unavailable': 'Made-up saving unavailable',
  'status-share-too-long': 'Made-up too long',
  'status-preview-link-copied': 'Made-up preview copied',
  'status-snapshot-link-copied': 'Made-up snapshot copied',
  'status-copy-manually': 'Made-up copy manually',
  'confirm-replace-with-snapshot': 'Made-up replace?',
  'no-notes-captured': 'Made-up nothing',
  'download-file-name': 'made-up-notes.txt',
  'download-default-title': 'Made-up notes',
  'download-facilitator-line': 'Made-up by {{facilitator}}',
  'download-experiment-line': '{{experimentNumber}} is {{experimentTitle}}'
}

// A made-up workshop page, as the server renders it, with two ideas
function page() {
  const attributes = Object.entries(copy)
    .map(([name, value]) => `data-text-${name}="${value}"`)
    .join(' ')
  const row = (
    idea,
    title
  ) => `<article data-workshop-idea="${idea}" data-workshop-title="${title}">
      <label for="note-${idea}">Notes</label>
      <textarea id="note-${idea}" disabled></textarea>
    </article>`
  return `<section data-module="workshop" ${attributes}>
    <button type="button" disabled data-workshop-part="save">Save</button>
    <button type="button" disabled data-workshop-part="share-link">Share</button>
    <button type="button" disabled data-workshop-part="download">Download</button>
    <button type="button" hidden data-workshop-part="save-copy">Save a copy</button>
    <a href="/workshop" data-workshop-part="open">Open yours</a>
    <p role="status" data-workshop-part="status">Loading</p>
    <label hidden data-workshop-part="share">Link<input readonly value=""></label>
    ${row(1, 'Made-up one')}${row(3, 'Made-up three')}
  </section>`
}

const part = (name) => document.querySelector(`[data-workshop-part="${name}"]`)
const status = () => part('status').textContent
const note = (idea) => document.querySelector(`#note-${idea}`)
const snapshots = () =>
  [...document.querySelectorAll('.workshop-snapshot')].map((p) => p.textContent)
const madeUpIdeas = new Set(['1', '3'])

function start(hash = '') {
  window.history.replaceState(null, '', `/workshop${hash}`)
  document.body.innerHTML = page()
  workshop(document.querySelector('[data-module="workshop"]'))
}

function type(idea, value) {
  note(idea).value = value
  note(idea).dispatchEvent(new Event('input'))
}

describe('the workshop module', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('with nothing saved, enables the notes and says they save automatically', () => {
    start()

    expect(status()).toBe('Made-up auto save')
    expect(note(1).disabled).toBe(false)
    expect(note(1).hidden).toBe(false)
    expect(part('save').disabled).toBe(false)
    expect(part('save').hidden).toBe(false)
    expect(part('share-link').disabled).toBe(false)
    expect(part('download').disabled).toBe(false)
    expect(part('save-copy').hidden).toBe(true)
    expect(part('open').hidden).toBe(true)
  })

  test('saves each note in the browser under today’s key as it is typed, and restores it', () => {
    start()
    type(3, 'A made-up note 🌱')

    expect(status()).toBe('Made-up saved')
    expect(JSON.parse(window.localStorage.getItem(WORKSHOP_KEY))).toEqual({
      ...emptyWorkshop(),
      notes: { 3: 'A made-up note 🌱' }
    })

    start()
    expect(status()).toBe('Made-up restored')
    expect(note(3).value).toBe('A made-up note 🌱')
    expect(note(1).value).toBe('')
  })

  test('says so when the browser cannot save', () => {
    start()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Made-up quota')
    })
    type(1, 'Made up')

    expect(status()).toBe('Made-up saving unavailable')
  })

  test('keeps a saved copy it cannot read, and leaves the notes disabled', () => {
    window.localStorage.setItem(WORKSHOP_KEY, '{"version":2}')
    start()

    expect(status()).toBe('Made-up load failed')
    expect(note(1).disabled).toBe(true)
    expect(part('share-link').disabled).toBe(true)
    expect(part('open').hidden).toBe(false)
    expect(window.localStorage.getItem(WORKSHOP_KEY)).toBe('{"version":2}')
  })

  test('copies a share link to the clipboard and shows it', async () => {
    const writeText = vi.fn().mockResolvedValue()
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    })
    start()
    type(1, 'Made up')
    part('share-link').click()
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled())

    const link = writeText.mock.calls[0][0]
    expect(link).toBe(
      `${window.location.origin}/workshop#notes=${encodeWorkshop(
        { ...emptyWorkshop(), notes: { 1: 'Made up' } },
        madeUpIdeas
      )}`
    )
    expect(part('share').hidden).toBe(false)
    expect(part('share').querySelector('input').value).toBe(link)
    // The tests run on localhost, where a link only works on this computer
    expect(status()).toBe('Made-up preview copied')

    type(1, 'Made up again')
    expect(part('share').hidden).toBe(true)
  })

  test('asks the reader to copy the link when the clipboard refuses', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('Made up')) },
      configurable: true
    })
    start()
    part('share-link').click()

    await vi.waitFor(() => expect(status()).toBe('Made-up copy manually'))
    expect(part('share').hidden).toBe(false)
  })

  test('offers no share link over 16,000 characters', () => {
    // Each note is within its 5,000 characters, but the link would be about 27,000
    window.localStorage.setItem(
      WORKSHOP_KEY,
      JSON.stringify({
        ...emptyWorkshop(),
        notes: { 1: '🌱'.repeat(2500), 3: '🌱'.repeat(2500) }
      })
    )
    start()
    part('share-link').click()

    expect(status()).toBe('Made-up too long')
    expect(part('share').hidden).toBe(true)
  })

  test('shows a shared snapshot read-only, keeping the reader’s own notes', () => {
    window.localStorage.setItem(
      WORKSHOP_KEY,
      JSON.stringify({ ...emptyWorkshop(), notes: { 1: 'My own' } })
    )
    const shared = encodeWorkshop(
      { ...emptyWorkshop(), notes: { 3: '<b>Shared</b>' } },
      madeUpIdeas
    )
    start(`#notes=${shared}`)

    expect(status()).toBe('Made-up snapshot')
    expect(note(1).hidden).toBe(true)
    expect(snapshots()).toEqual(['Made-up nothing', '<b>Shared</b>'])
    expect(document.querySelector('.workshop-snapshot b')).toBeNull()
    expect(part('save').hidden).toBe(true)
    expect(part('save-copy').hidden).toBe(false)
    expect(part('open').hidden).toBe(false)
    expect(JSON.parse(window.localStorage.getItem(WORKSHOP_KEY)).notes).toEqual(
      { 1: 'My own' }
    )
  })

  test('saves a shared snapshot as the reader’s own notes only when they confirm', () => {
    const shared = encodeWorkshop(
      { ...emptyWorkshop(), notes: { 3: 'Shared' } },
      madeUpIdeas
    )
    start(`#notes=${shared}`)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    part('save-copy').click()

    expect(confirm).toHaveBeenCalledWith('Made-up replace?')
    expect(window.localStorage.getItem(WORKSHOP_KEY)).toBeNull()

    confirm.mockReturnValue(true)
    part('save-copy').click()

    expect(JSON.parse(window.localStorage.getItem(WORKSHOP_KEY)).notes).toEqual(
      { 3: 'Shared' }
    )
    expect(window.location.hash).toBe('')
    expect(snapshots()).toEqual([])
    expect(note(3).hidden).toBe(false)
    expect(note(3).value).toBe('Shared')
    expect(part('save').hidden).toBe(false)
    expect(part('save-copy').hidden).toBe(true)
    expect(part('open').hidden).toBe(true)
  })

  test('says a share link it cannot read could not be loaded', () => {
    start('#notes=not-a-snapshot')

    expect(status()).toBe('Made-up load failed')
    expect(part('share-link').disabled).toBe(true)
    expect(part('open').hidden).toBe(false)
  })

  test('downloads the notes as a text file, with the ideas that have notes, in order', async () => {
    window.localStorage.setItem(
      WORKSHOP_KEY,
      JSON.stringify({
        ...emptyWorkshop(),
        facilitator: 'Zoë',
        notes: { 3: 'Third', 1: ' ' }
      })
    )
    start()
    let blob
    URL.createObjectURL = vi.fn((made) => {
      blob = made
      return 'blob:made-up'
    })
    URL.revokeObjectURL = vi.fn()
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function () {
        expect(this.download).toBe('made-up-notes.txt')
        expect(this.href).toBe('blob:made-up')
      })
    part('download').click()

    expect(click).toHaveBeenCalled()
    expect(blob.type).toBe('text/plain;charset=utf-8')
    expect(await blob.text()).toBe(
      'Made-up notes\nMade-up by Zoë\n\n03 is Made-up three\nThird\n'
    )
  })
})
