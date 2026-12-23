/**
 * The geometry of the stories page's connection map, in the SVG's own units, as today's page draws
 * it: the people across the top, each area's box under the people who inspired it, a thread from
 * each person to each of their areas, and a person marked `below` drawn under their area instead.
 * Positions become SVG attributes, which the content security policy does not govern (spec 003
 * research R5).
 */

const width = 1200
const height = 635
const personY = 92
const personRadius = 46
const linkTop = 208
const areaY = 330
const areaHeight = 100
const belowY = areaY + areaHeight + 118
const branchCaptionY = 512

/** Splits a long name over two lines at its first space, as today's map does. */
function nameLines(name) {
  const space = name.indexOf(' ')
  return name.length > 9 && space > 0
    ? [name.slice(0, space), name.slice(space + 1)]
    : [name]
}

/**
 * @param {object} map
 * @param {Array<{ key: string, name: string }>} map.people  every person, in the page's order
 * @param {Array<{ key: string, map: { x: number, width: number, lines: string[] },
 *   people: Array<{ person: string, link: string, below?: boolean }>, branchFrom?: string }>}
 *   map.lanes  every lane, in the page's order
 */
export function connectionMap({ people, lanes }) {
  // Whom each person sits below, if anyone
  const belowArea = new Map(
    lanes.flatMap((lane) =>
      lane.people
        .filter(({ below }) => below)
        .map(({ person }) => [person, lane.key])
    )
  )
  const boxes = new Map(lanes.map((lane) => [lane.key, lane.map]))

  const top = people.filter(({ key }) => !belowArea.has(key))
  const spacing = top.length > 1 ? (width - 150) / (top.length - 1) : 0
  const positions = new Map(
    top.map(({ key }, index) => [key, { x: 75 + index * spacing, y: personY }])
  )
  for (const [person, area] of belowArea) {
    const box = boxes.get(area)
    positions.set(person, { x: box.x + box.width / 2, y: belowY })
  }

  const threads = lanes.flatMap((lane) => {
    const box = lane.map
    const above = lane.people.filter(({ person }) => !belowArea.has(person))
    const under = lane.people.filter(
      ({ person }) => belowArea.get(person) === lane.key
    )
    const spread = Math.min(46, box.width / (above.length + 1))
    return [
      ...above.map(({ person, link }, index) => {
        const from = positions.get(person)?.x ?? 0
        const to =
          box.x + box.width / 2 + (index - (above.length - 1) / 2) * spread
        const end = areaY - 6
        return {
          person,
          link,
          d: `M ${from} ${linkTop} C ${from} 272, ${to} 262, ${to} ${end}`
        }
      }),
      // The thread runs from the bottom of the area down to the person
      ...under.map(({ person, link }) => {
        const { x, y } = positions.get(person)
        return {
          person,
          link,
          d: `M ${x} ${areaY + areaHeight + 2} L ${x} ${y - personRadius - 8}`
        }
      })
    ]
  })

  // A lane that grew from another: a dashed arrow from under the other's box to its own
  const branches = lanes
    .filter((lane) => lane.branchFrom && boxes.has(lane.branchFrom))
    .map((lane) => {
      const parent = boxes.get(lane.branchFrom)
      const from = parent.x + parent.width - 40
      const to = lane.map.x + lane.map.width / 2
      const bottom = areaY + areaHeight
      return {
        d: `M ${from} ${bottom + 2} C ${from} 492, ${to} 492, ${to} ${bottom + 10}`,
        captionX: (from + to) / 2,
        captionY: branchCaptionY
      }
    })

  return {
    viewBox: `0 0 ${width} ${height}`,
    branches,
    areas: lanes.map((lane) => {
      const { x, width: boxWidth, lines } = lane.map
      return {
        key: lane.key,
        x,
        y: areaY,
        width: boxWidth,
        height: areaHeight,
        shadow: { x: x + 6, y: areaY + 6 },
        focus: {
          x: x - 6,
          y: areaY - 6,
          width: boxWidth + 12,
          height: areaHeight + 12
        },
        label: { x: x + 16, y: areaY + 26 },
        lines: lines.map((line, index) => ({
          text: line,
          x: x + 16,
          y: areaY + 56 + index * 24
        }))
      }
    }),
    people: people.map(({ key, name }) => {
      const { x, y } = positions.get(key)
      return {
        key,
        x,
        y,
        r: personRadius,
        clipR: personRadius - 2,
        focusR: personRadius + 7,
        shadow: { x: x + 5, y: y + 5 },
        image: {
          x: x - personRadius,
          y: y - personRadius,
          size: personRadius * 2
        },
        threads: threads.filter((thread) => thread.person === key),
        lines: nameLines(name).map((line, index) => ({
          text: line,
          x,
          y: y + 76 + index * 17
        }))
      }
    })
  }
}
