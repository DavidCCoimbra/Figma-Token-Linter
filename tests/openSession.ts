import type { FindingDetail, PluginMessage, Results } from '../src/messages'
import { createSession, type Session } from '../src/plugin/session'
import type { FakeHost } from './fakeHost'

export interface OpenSession {
  session: Session
  messages: readonly PluginMessage[]
  results: () => Results
  detail: () => FindingDetail
  findingOn: (layerId: string) => string
}

export function openSession(host: FakeHost): OpenSession {
  const messages: PluginMessage[] = []
  const session = createSession({ host, send: (message) => messages.push(message) })

  function results(): Results {
    const latest = messages.filter((message) => message.type === 'results').at(-1)
    if (!latest) throw new Error('No results were sent')
    return latest.results
  }

  return {
    session,
    messages,
    results,
    detail: () => {
      const latest = messages.filter((message) => message.type === 'detail').at(-1)
      if (!latest) throw new Error('No detail was sent')
      return latest.detail
    },
    findingOn: (layerId) => {
      const finding = results().findings.find((candidate) => candidate.layerId === layerId)
      if (!finding) throw new Error(`No finding on ${layerId}`)
      return finding.id
    },
  }
}
