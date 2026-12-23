/**
 * Opens a concept video in its takeover, instead of following the link to the video itself. The
 * takeover is a modal dialog: the browser traps focus in it, closes it on Escape and returns
 * focus to the link. While it is open the page behind does not scroll; on closing, the video
 * stops. The person asked for the video, so it starts with sound straight away.
 *
 * Where the browser has no modal dialog, the link is left to play the video itself.
 */
export function conceptVideo(link) {
  const dialog = document.getElementById(link.dataset.dialog)
  if (!dialog || typeof dialog.showModal !== 'function') {
    return
  }

  const root = document.documentElement
  const video = dialog.querySelector('video')
  link.setAttribute('aria-haspopup', 'dialog')

  link.addEventListener('click', (event) => {
    event.preventDefault()
    dialog.showModal()
    root.classList.add('has-takeover')
    video.play().catch(() => {
      // The browser may refuse to play; the video's own controls are there
    })
  })

  dialog
    .querySelector('.video-takeover-back')
    .addEventListener('click', () => dialog.close())

  dialog.addEventListener('close', () => {
    video.pause()
    root.classList.remove('has-takeover')
  })
}
