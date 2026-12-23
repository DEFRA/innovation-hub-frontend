/**
 * Page script tests share one window and document, and each test starts its module afresh. This
 * removes the listeners each test adds to them when it ends, so one test's module cannot answer
 * another's events.
 */
export function removeListenersAfterEachTest() {
  let added

  beforeEach(() => {
    added = []
    for (const target of [window, document]) {
      const add = target.addEventListener.bind(target)
      vi.spyOn(target, 'addEventListener').mockImplementation((...args) => {
        added.push([target, ...args])
        add(...args)
      })
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    for (const [target, ...args] of added) {
      target.removeEventListener(...args)
    }
  })
}
