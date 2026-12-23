import { askToRestore } from './scroll-memory.js'

/**
 * A story's way back to the stories page, which returns the reader to their place there. Without
 * JavaScript it opens the stories page at the top.
 */
export function storyBack(link) {
  link.addEventListener('click', askToRestore)
}
