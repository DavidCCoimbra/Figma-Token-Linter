type AnyNode = SceneNode | RemovedNode

export interface SeenNodes {
  remember: (node: AnyNode) => void
  find: (nodeId: string) => Promise<SceneNode | null>
}

export function createSeenNodes(): SeenNodes {
  const seen = new Map<string, AnyNode>()

  return {
    remember: (node) => {
      if (!node.removed || !seen.has(node.id)) seen.set(node.id, node)
    },
    find: async (nodeId) => {
      const node = seen.get(nodeId) ?? (await figma.getNodeByIdAsync(nodeId))
      return node && !node.removed && node.type !== 'PAGE' && node.type !== 'DOCUMENT' ? node : null
    },
  }
}
