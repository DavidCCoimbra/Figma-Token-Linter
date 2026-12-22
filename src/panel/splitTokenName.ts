export interface TokenNameParts {
  head: string
  tail: string
}

const LAST_PART = /(?<=\/)\d+$|\/[^/]*[^/\d][^/]*$/
const TAIL_LENGTH = 4

export function splitTokenName(name: string): TokenNameParts {
  const start = LAST_PART.exec(name)?.index ?? Math.max(0, name.length - TAIL_LENGTH)
  return { head: name.slice(0, start), tail: name.slice(start) }
}
