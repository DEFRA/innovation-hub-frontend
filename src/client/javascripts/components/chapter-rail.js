/**
 * The contents rail beside the chapters. It marks the chapter being read, with aria-current and
 * the rail label's "N of M", so readers know where they are. Without script it is still a list of
 * links to the chapters.
 */
export function chapterRail(rail) {
  const links = [...rail.querySelectorAll('a[href^="#"]')]
  const label = rail.querySelector('.inv-rail-label')
  const positionText = rail.dataset.positionText
  const position = document.createElement('span')
  position.setAttribute('aria-hidden', 'true')

  const sections = links
    .map((link) => document.getElementById(link.hash.slice(1)))
    .filter(Boolean)

  function mark(id) {
    const index = links.findIndex((link) => link.hash === `#${id}`)
    links.forEach((link, linkIndex) => {
      if (linkIndex === index) {
        link.setAttribute('aria-current', 'location')
      } else {
        link.removeAttribute('aria-current')
      }
    })
    position.textContent = ` ${positionText
      .replace('{{chapterNumber}}', String(index + 1))
      .replace('{{chapterCount}}', String(links.length))}`
    label.append(position)
  }

  // A chapter counts as current once its top passes the upper third of the screen
  const observer = new window.IntersectionObserver(
    (entries) => {
      const [first] = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (first) {
        mark(first.target.id)
      }
    },
    { rootMargin: '-20% 0px -65% 0px' }
  )
  sections.forEach((section) => observer.observe(section))
}
