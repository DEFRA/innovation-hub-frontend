/**
 * A silent looping animation: it plays from the start once nearly half of it is in view, and
 * pauses when it leaves. Its button plays and pauses it; once the reader pauses it, it stays
 * paused until they play it again. It never starts by itself when the reader asks for reduced
 * motion, and stops if they ask for it while it plays.
 *
 * The script takes the browser's own controls away, which the page gives for readers without it.
 */
export function exampleVideo(frame) {
  const video = frame.querySelector('video')
  const button = frame.querySelector('.example-video-toggle')
  const words = button.dataset
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let pausedByReader = false

  video.removeAttribute('controls')

  function showPaused(paused) {
    button.textContent = paused ? words.playText : words.pauseText
    button.setAttribute(
      'aria-label',
      paused ? words.playLabel : words.pauseLabel
    )
  }

  function play() {
    video.play().then(
      () => showPaused(false),
      () => showPaused(true)
    )
  }

  function pause() {
    video.pause()
    showPaused(true)
  }

  button.addEventListener('click', () => {
    if (video.paused) {
      pausedByReader = false
      play()
    } else {
      pausedByReader = true
      pause()
    }
  })

  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      pausedByReader = true
      pause()
    }
  })

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    return
  }

  // A clear share of the frame on screen, not a thin strip at the edge
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) {
        pause()
      } else if (!reduceMotion.matches && !pausedByReader) {
        // From the start, so it is never already part way through when it comes into view
        video.currentTime = 0
        play()
      }
    },
    { threshold: 0.45 }
  )
  observer.observe(frame)
}
