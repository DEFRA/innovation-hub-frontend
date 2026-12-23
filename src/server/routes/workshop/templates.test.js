import { load } from 'cheerio'

import { createServer } from '#/server/server.js'
import { getBackendClient } from '#/server/common/helpers/backend-client.js'
import { signedIn } from '#/test-helpers/auth.js'
import {
  madeUpItem,
  madeUpOriginal,
  madeUpView
} from '#/test-helpers/content-view.js'

const backend = { get: vi.fn() }

vi.mock('#/server/common/helpers/backend-client.js', () => ({
  getBackendClient: vi.fn()
}))

// Made-up copy for the names the template and the module ask for
const text = {
  pageTitle: 'Made-up workshop',
  pageDescription: 'A made-up description',
  heading: 'Made-up notes',
  intro: 'Note made-up things.',
  saveNotesButton: 'Save made-up notes',
  copyShareLinkButton: 'Copy a made-up link',
  downloadNotesButton: 'Download made-up notes',
  downloadWordNotesLinkText: 'Download the made-up template',
  saveEditableCopyButton: 'Save a made-up copy',
  openWorkshopLinkText: 'Open your made-up workshop',
  statusLoading: 'Loading made-up notes…',
  statusSharedSnapshot: 'A made-up snapshot',
  statusRestored: 'Made-up notes restored',
  statusAutoSave: 'Made-up notes save themselves',
  statusLoadFailed: 'Made-up notes could not load',
  statusSaved: 'Made-up notes saved',
  statusSavingUnavailable: 'Made-up saving is off',
  statusShareTooLong: 'Made-up notes are too long',
  statusPreviewLinkCopied: 'Made-up preview link copied',
  statusSnapshotLinkCopied: 'Made-up link copied',
  statusCopyManually: 'Copy the made-up link',
  confirmReplaceWithSnapshot: 'Replace your made-up notes?',
  shareLinkLabel: 'Made-up link',
  thumbnailAriaLabel:
    '{{experimentNumber}}: read {{experimentTitle}} (opens in a new tab)',
  experimentEyebrow: 'Idea {{experimentNumber}} / {{horizon}}',
  readExperimentLinkText: 'Read the made-up idea ↗',
  newTabHidden: ' (opens in a new tab)',
  notesLabel: 'Made-up notes',
  notesLabelHidden: ' for {{experimentTitle}}',
  notesPlaceholder: 'Any made-up thoughts?',
  noNotesCaptured: 'No made-up notes.',
  downloadFileName: 'made-up-notes.txt',
  downloadDefaultTitle: 'Made-up notes',
  downloadFacilitatorLine: 'Made up by {{facilitator}}',
  downloadExperimentLine: '{{experimentNumber}} — {{experimentTitle}}',
  noScriptMessage: 'Made-up notes need JavaScript.'
}

const content = (changes = {}) =>
  madeUpView({
    page: madeUpItem(
      'page',
      'workshop',
      {
        text: { ...text, ...changes },
        media: { wordNotes: 'media/downloads/made-up-notes.docx' }
      },
      { 'media/downloads/made-up-notes.docx': '/media/made-up-notes-key.docx' }
    ),
    kinds: {
      originalExperiment: [
        madeUpOriginal(1, { horizon: 'Later', cardColour: 'pink' }),
        madeUpOriginal(29)
      ]
    }
  })

describe('the workshop', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(() => {
    getBackendClient.mockReturnValue(backend)
    backend.get.mockReset()
    backend.get.mockResolvedValue({ statusCode: 200, payload: content() })
  })

  async function open(url = '/workshop') {
    const response = await server.inject({ url, auth: signedIn() })
    expect(response.statusCode).toBe(200)
    return load(response.result)
  }

  test.each(['/workshop', '/assess/workshop'])(
    '%s reads the workshop page and the ideas',
    async (url) => {
      const $ = await open(url)

      const query = new URL(backend.get.mock.calls[0][0], 'http://backend')
        .searchParams
      expect(query.get('path')).toBe('/workshop')
      expect(query.getAll('kind')).toContain('originalExperiment')
      expect($('title').text()).toBe('Made-up workshop')
      expect($('h1#workshop-title').text()).toBe('Made-up notes')
    }
  )

  test('has no header: the skip link goes straight to the notes', async () => {
    const $ = await open()

    expect($('header')).toHaveLength(0)
    expect($('body > main#main-content > section.workshop-shell')).toHaveLength(
      1
    )
  })

  test('renders the notes as they are before the module loads them', async () => {
    const $ = await open()

    expect(
      $(
        '[data-workshop-part="save"], [data-workshop-part="share-link"], [data-workshop-part="download"]'
      )
        .map((_i, el) => $(el).attr('disabled'))
        .get()
    ).toEqual(['disabled', 'disabled', 'disabled'])
    expect($('[data-workshop-part="save-copy"]').attr('hidden')).toBe('hidden')
    expect($('[data-workshop-part="open"]').attr('href')).toBe('/workshop')
    expect($('[data-workshop-part="status"]').attr('role')).toBe('status')
    expect($('[data-workshop-part="status"]').text()).toBe(
      'Loading made-up notes…'
    )
    expect($('[data-workshop-part="share"]').attr('hidden')).toBe('hidden')
    expect(
      $('textarea')
        .map((_i, el) => $(el).attr('disabled'))
        .get()
    ).toEqual(['disabled', 'disabled'])
  })

  test('says without JavaScript that the notes need it', async () => {
    const $ = await open()

    expect($('noscript').text()).toContain('Made-up notes need JavaScript.')
  })

  test('gives the module its copy as data-text attributes', async () => {
    const $ = await open()
    const root = $('[data-module="workshop"]')

    expect(root.attr('data-text-status-saved')).toBe('Made-up notes saved')
    expect(root.attr('data-text-confirm-replace-with-snapshot')).toBe(
      'Replace your made-up notes?'
    )
    expect(root.attr('data-text-download-experiment-line')).toBe(
      '{{experimentNumber}} — {{experimentTitle}}'
    )
    expect(root.attr('data-text-download-file-name')).toBe('made-up-notes.txt')
  })

  test('links to the notes template through its media key, with its file name', async () => {
    const $ = await open()
    const link = $('a[download]')

    expect(link.attr('href')).toBe('/media/made-up-notes-key.docx')
    expect(link.attr('download')).toBe('made-up-notes.docx')
    expect(link.text()).toBe('Download the made-up template')
  })

  test('has a row for each idea, with a labelled note', async () => {
    const $ = await open()
    const rows = $('article.workshop-row')

    expect(
      rows.map((_i, el) => $(el).attr('data-workshop-idea')).get()
    ).toEqual(['1', '29'])
    const first = rows.first()
    expect(first.attr('aria-labelledby')).toBe('experiment-1')
    expect(first.attr('data-workshop-title')).toBe('Made-up idea 1')
    expect(first.find('h2#experiment-1').text()).toBe('Made-up idea 1')
    expect(first.find('.eyebrow').text()).toBe('Idea 01 / Later')
    const thumbnail = first.find('a.workshop-thumbnail')
    expect(thumbnail.attr('class')).toBe('workshop-thumbnail colour-pink')
    expect(thumbnail.attr('href')).toBe('/experiment/01-made-up-idea')
    expect(thumbnail.attr('target')).toBe('_blank')
    expect(thumbnail.attr('aria-label')).toBe(
      '01: read Made-up idea 1 (opens in a new tab)'
    )
    expect(thumbnail.find('img').attr('src')).toBe(
      '/media/drawing-original-1.svg'
    )
    expect(first.find('.workshop-read').text()).toBe(
      'Read the made-up idea ↗ (opens in a new tab)'
    )
    expect(first.find('label').attr('for')).toBe('note-1')
    expect(first.find('label').text()).toBe('Made-up notes for Made-up idea 1')
    const note = first.find('textarea#note-1')
    expect(note.attr('maxlength')).toBe('5000')
    expect(note.attr('placeholder')).toBe('Any made-up thoughts?')
  })

  test('refuses copy without what the module needs', async () => {
    backend.get.mockResolvedValue({
      statusCode: 200,
      payload: content({ statusSaved: undefined })
    })
    const response = await server.inject({ url: '/workshop', auth: signedIn() })

    expect(response.statusCode).toBe(500)
  })
})
