/**
 * The pack's "Back" link. It goes to the previous page when there is one; otherwise, and without
 * JavaScript, it follows its own link to the page's parent.
 */
export function backLink(link) {
  link.addEventListener('click', (event) => {
    if (window.history.length <= 1) {
      return
    }

    event.preventDefault()
    window.history.back()
  })
}
