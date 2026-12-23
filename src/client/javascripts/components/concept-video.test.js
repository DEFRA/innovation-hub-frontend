// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { conceptVideo } from './concept-video.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

const params = {
  id: 'made-up-video',
  video: {
    src: '/media/made-up.mp4',
    poster: '/media/made-up.jpg',
    captions: '/media/made-up.vtt'
  },
  title: 'A made-up video',
  label: 'A made-up video, with captions',
  caption: 'Made up, one second long.',
  backText: 'Back to the made-up area',
  captionsLabel: 'Made-up English'
}

// jsdom has no modal dialog: these stand in for the browser's
function withModalDialog(dialog) {
  dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''))
  dialog.close = vi.fn(() => {
    dialog.removeAttribute('open')
    dialog.dispatchEvent(new Event('close'))
  })
}

function render({ modal = true } = {}) {
  document.documentElement.className = ''
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "concept-video/macro.njk" import appConceptVideoLink, appConceptVideoTakeover %}' +
      '<p>Made-up words {{ appConceptVideoLink({ id: params.id, src: params.video.src, text: "Watch it" }) }}</p>' +
      '{{ appConceptVideoTakeover(params) }}',
    { params }
  )
  const link = document.querySelector('a')
  const dialog = document.querySelector('dialog')
  const video = dialog.querySelector('video')
  if (modal) withModalDialog(dialog)
  video.play = vi.fn(() => Promise.resolve())
  video.pause = vi.fn()
  conceptVideo(link)
  return { link, dialog, video }
}

function click(element) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  element.dispatchEvent(event)
  return event
}

describe('#conceptVideo', () => {
  test('renders a link to the video itself, for readers without JavaScript', () => {
    const { link, dialog, video } = render({ modal: false })

    expect(link.getAttribute('href')).toBe('/media/made-up.mp4')
    expect(link.textContent).toBe('Watch it →')
    expect(link.hasAttribute('aria-haspopup')).toBe(false)
    expect(click(link).defaultPrevented).toBe(false)
    expect(dialog.getAttribute('aria-labelledby')).toBe('made-up-video-title')
    expect(document.getElementById('made-up-video-title').textContent).toBe(
      'A made-up video'
    )
    expect(video.getAttribute('aria-label')).toBe(
      'A made-up video, with captions'
    )
    expect(video.getAttribute('poster')).toBe('/media/made-up.jpg')
    expect(video.querySelector('source').getAttribute('src')).toBe(
      '/media/made-up.mp4'
    )
    const track = video.querySelector('track')
    expect([
      track.getAttribute('kind'),
      track.getAttribute('src'),
      track.getAttribute('label')
    ]).toEqual(['captions', '/media/made-up.vtt', 'Made-up English'])
  })

  test('opens the takeover, stops the page scrolling and plays the video', () => {
    const { link, dialog, video } = render()

    expect(link.getAttribute('aria-haspopup')).toBe('dialog')
    expect(click(link).defaultPrevented).toBe(true)
    expect(dialog.showModal).toHaveBeenCalledTimes(1)
    expect(document.documentElement.classList).toContain('has-takeover')
    expect(video.play).toHaveBeenCalledTimes(1)
  })

  test('the back button closes it, which stops the video and lets the page scroll', () => {
    const { link, dialog, video } = render()
    click(link)

    click(dialog.querySelector('.video-takeover-back'))

    expect(dialog.close).toHaveBeenCalledTimes(1)
    expect(video.pause).toHaveBeenCalledTimes(1)
    expect(document.documentElement.classList).not.toContain('has-takeover')
  })

  test('closing it any other way, such as with Escape, does the same', () => {
    const { link, dialog, video } = render()
    click(link)

    dialog.removeAttribute('open')
    dialog.dispatchEvent(new Event('close'))

    expect(video.pause).toHaveBeenCalledTimes(1)
    expect(document.documentElement.classList).not.toContain('has-takeover')
  })

  test('still opens the takeover when the browser will not play the video', async () => {
    const { link, dialog, video } = render()
    video.play.mockReturnValue(Promise.reject(new Error('Not allowed')))

    click(link)
    await Promise.resolve()

    expect(dialog.showModal).toHaveBeenCalledTimes(1)
  })
})
