// @vitest-environment jsdom
import { nunjucksEnvironment } from '#/config/nunjucks/nunjucks.js'
import { exampleVideo } from './example-video.js'
import { removeListenersAfterEachTest } from '#/test-helpers/dom-listeners.js'

removeListenersAfterEachTest()

const words = {
  playText: 'Made-up play',
  playLabel: 'Play the made-up loop',
  pauseText: 'Made-up pause',
  pauseLabel: 'Pause the made-up loop'
}

// jsdom plays no media and watches nothing scroll: these stand in for the browser's
let observed
let reducedMotion

function standIns({ reduce = false, refusePlay = false } = {}) {
  observed = undefined
  reducedMotion = {
    matches: reduce,
    listeners: [],
    addEventListener: (_type, listener) =>
      reducedMotion.listeners.push(listener)
  }
  vi.stubGlobal('matchMedia', () => reducedMotion)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback, options) {
        observed = { callback, options }
      }

      observe(element) {
        observed.element = element
      }
    }
  )
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () {
    if (refusePlay) {
      return Promise.reject(new Error('Refused'))
    }
    Object.defineProperty(this, 'paused', { value: false, configurable: true })
    return Promise.resolve()
  })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { value: true, configurable: true })
  })
}

function render(options) {
  standIns(options)
  document.body.innerHTML = nunjucksEnvironment.renderString(
    '{% from "example-video/macro.njk" import appExampleVideo %}{{ appExampleVideo(params) }}',
    {
      params: { media: '/media/made-up.mp4', label: 'A made-up loop', words }
    }
  )
  const frame = document.querySelector('figure')
  exampleVideo(frame)
  return {
    frame,
    video: frame.querySelector('video'),
    button: frame.querySelector('button')
  }
}

const seen = (isIntersecting) => observed.callback([{ isIntersecting }])
const settle = () => new Promise((resolve) => setTimeout(resolve))
const shows = (button) => [
  button.textContent,
  button.getAttribute('aria-label')
]

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the example video', () => {
  test('takes the browser’s controls away, and offers its own button', () => {
    const { video, button } = render()

    expect(video.hasAttribute('controls')).toBe(false)
    expect(shows(button)).toEqual(['Made-up play', 'Play the made-up loop'])
  })

  test('plays from the start once nearly half is in view, and pauses when it leaves', async () => {
    const { frame, video, button } = render()

    expect(observed.element).toBe(frame)
    expect(observed.options).toEqual({ threshold: 0.45 })

    video.currentTime = 3
    seen(true)
    await settle()
    expect(video.play).toHaveBeenCalledTimes(1)
    expect(video.currentTime).toBe(0)
    expect(shows(button)).toEqual(['Made-up pause', 'Pause the made-up loop'])

    seen(false)
    expect(video.pause).toHaveBeenCalledTimes(1)
    expect(shows(button)).toEqual(['Made-up play', 'Play the made-up loop'])
  })

  test('stays paused when the reader paused it, until they play it again', async () => {
    const { video, button } = render()

    seen(true)
    await settle()
    button.click()
    expect(video.paused).toBe(true)

    seen(false)
    seen(true)
    await settle()
    expect(video.play).toHaveBeenCalledTimes(1)

    button.click()
    await settle()
    expect(video.play).toHaveBeenCalledTimes(2)
    expect(shows(button)).toEqual(['Made-up pause', 'Pause the made-up loop'])
  })

  test('never starts by itself under reduced motion, but the reader can play it', async () => {
    const { video, button } = render({ reduce: true })

    expect(observed).toBeUndefined()

    button.click()
    await settle()
    expect(video.play).toHaveBeenCalledTimes(1)
  })

  test('stops when the reader asks for reduced motion while it plays', async () => {
    const { video, button } = render()

    seen(true)
    await settle()
    reducedMotion.matches = true
    reducedMotion.listeners.forEach((listener) => listener())
    expect(video.paused).toBe(true)

    seen(false)
    seen(true)
    await settle()
    expect(video.play).toHaveBeenCalledTimes(1)
    expect(shows(button)).toEqual(['Made-up play', 'Play the made-up loop'])
  })

  test('still offers play when the browser refuses to play', async () => {
    const { button } = render({ refusePlay: true })

    seen(true)
    await settle()
    expect(shows(button)).toEqual(['Made-up play', 'Play the made-up loop'])
  })
})
