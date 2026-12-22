import { onMounted, onUnmounted } from 'vue'

function isTextField(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

export function useUndoShortcut(onUndo: () => void): void {
  function handleKeydown(event: KeyboardEvent) {
    const isUndo = event.key.toLowerCase() === 'z' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey
    if (!isUndo || isTextField(event.target)) return
    event.preventDefault()
    onUndo()
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })
  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
  })
}
