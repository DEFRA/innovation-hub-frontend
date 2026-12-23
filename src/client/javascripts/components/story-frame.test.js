// @vitest-environment jsdom
import { storyFrame } from './story-frame.js'

let frames, observed, mediaListeners, desktop

// jsdom does not lay out, observe sizes or read media queries, so the tests stand in for them
beforeEach(() => {
  frames = []
  observed = []
  mediaListeners = []
  desktop = true
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frames.push(frame)
  )
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback
    }

    observe(element) {
      observed.push({ element, callback: this.callback })
    }
  }
  window.matchMedia = vi.fn(() => ({
    get matches() {
      return desktop
    },
    addEventListener: (_type, listener) => mediaListeners.push(listener)
  }))
  document.body.innerHTML = '<div class="story-frame"></div>'
})

afterEach(() => {
  vi.restoreAllMocks()
})

function frameOf(width) {
  const frame = document.querySelector('.story-frame')
  Object.defineProperty(frame, 'clientWidth', {
    value: width,
    configurable: true
  })
  return frame
}

function resize(frame, width) {
  Object.defineProperty(frame, 'clientWidth', {
    value: width,
    configurable: true
  })
  observed[0].callback()
  frames.splice(0).forEach((frame) => frame())
}

const zoom = (frame) => frame.style.getPropertyValue('--poster-zoom')

test('scales the poster to fill the frame from 1180px up, rounded down', () => {
  const frame = frameOf(1100)

  storyFrame(frame)

  expect(zoom(frame)).toBe('0.858')
  expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1180px)')
})

test('never scales the poster past one and a half times', () => {
  const frame = frameOf(3000)

  storyFrame(frame)

  expect(zoom(frame)).toBe('1.5')
})

test('rescales when the frame changes width, on the next frame', () => {
  const frame = frameOf(1100)
  storyFrame(frame)

  resize(frame, 1280.69)

  expect(zoom(frame)).toBe('1')
})

test('leaves the poster unscaled below 1180px, and drops the zoom when the screen narrows', () => {
  const frame = frameOf(1100)
  storyFrame(frame)

  desktop = false
  mediaListeners[0]()
  frames.splice(0).forEach((frame) => frame())

  expect(zoom(frame)).toBe('')
})
