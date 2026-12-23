/** The words of prose's paragraphs, without their formatting: for a page's description. */
export function plainText(blocks) {
  return blocks
    .filter((block) => block.type === 'paragraph')
    .map((block) =>
      block.content
        .flatMap((run) => (run.link ? run.content : [run]))
        .map((run) => run.text)
        .join('')
    )
    .join(' ')
}
