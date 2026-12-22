type AnyNode = SceneNode | RemovedNode

export interface SeenNodes {
  remember: (nodeId: string, node: AnyNode) => void
  find: (nodeId: string) => Promise<SceneNode | null>
}

export function isReachable(node: BaseNode | RemovedNode): node is SceneNode {
  try {
    return !node.removed && node.type !== 'PAGE' && node.type !== 'DOCUMENT'
  } catch {
    return false
  }
}

export function createSeenNodes(): SeenNodes {
  const seen = new Map<string, AnyNode>()

  return {
    remember: (nodeId, node) => {
      if (isReachable(node) || !seen.has(nodeId)) seen.set(nodeId, node)
    },
    find: async (nodeId) => {
      const node = seen.get(nodeId) ?? (await figma.getNodeByIdAsync(nodeId))
      return node && isReachable(node) ? node : null
    },
  }
}
