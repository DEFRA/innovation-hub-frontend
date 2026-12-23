// @vitest-environment jsdom
import { scaleToFit } from './scale-to-fit.js'

let frames, observed

// jsdom does not lay out or observe sizes, so the tests stand in for them
beforeEach(() => {
  frames = []
  observed = []
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) =>
    frames.push(frame)
  )
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback
    }

    observe(element) {
      observed.push(this.callback)
    }
  }
})

afterEach(() => {
  vi.restoreAllMocks()
})

// The stylesheet gives each box its design width
function boxOf(designWidth, width) {
  document.body.innerHTML = `<div class="scale-to-fit"><div class="scale-to-fit-inner"></div></div>`
  const box = document.querySelector('.scale-to-fit')
  box.style.setProperty('--fit-w', designWidth)
  Object.defineProperty(box, 'clientWidth', {
    value: width,
    configurable: true
  })
  return box
}

const scale = (box) => box.style.getPropertyValue('--fit-scale')

test('scales the composition down to the box’s width, rounded down', () => {
  const box = boxOf('547.232px', 300)

  scaleToFit(box)

  expect(scale(box)).toBe('0.548')
})

test('never scales the composition up', () => {
  const box = boxOf('479.022px', 900)

  scaleToFit(box)

  expect(scale(box)).toBe('1')
})

test('rescales when the box changes width, on the next frame', () => {
  const box = boxOf('500px', 250)
  scaleToFit(box)

  Object.defineProperty(box, 'clientWidth', { value: 400, configurable: true })
  observed[0]()
  frames.splice(0).forEach((frame) => frame())

  expect(scale(box)).toBe('0.8')
})

test('leaves a box with no design width alone', () => {
  const box = boxOf('', 300)

  scaleToFit(box)

  expect(scale(box)).toBe('')
  expect(observed).toHaveLength(0)
})
