import type { BytemdPlugin } from 'bytemd'

/**
 * Toggles the state of the i-th task list item checkbox in the markdown source.
 * Excludes checkboxes inside code blocks or HTML comments to prevent incorrect toggling.
 */
export function toggleTaskListItem(markdown: string, indexToToggle: number): string {
  // Matches:
  // 1. Fenced code blocks (``` ... ```)
  // 2. HTML comments (<!-- ... -->)
  // 3. Inline code (` ... `)
  // 4. Actual task list items (e.g. - [ ] or * [x]) at the beginning of lines
  const regex = /(```[\s\S]*?```|<!--[\s\S]*?-->|`[^`\n]*`|^(\s*[-*+]|\s*\d+\.)\s+\[([ xX])\])/gm

  let currentIndex = 0

  return markdown.replace(regex, (match, fullGroup, prefix, bracketContent) => {
    // If it's a code block or HTML comment, ignore it and return unchanged
    if (match.startsWith('`') || match.startsWith('<')) {
      return match
    }

    // If it matches a real checkbox
    if (currentIndex === indexToToggle) {
      const newBracketContent = bracketContent === ' ' ? 'x' : ' '
      currentIndex++
      return `${prefix} [${newBracketContent}]`
    }

    currentIndex++
    return match
  })
}

/**
 * ByteMD plugin that makes GFM task list checkboxes interactive in the preview.
 * When clicked, it triggers the callback to update the underlying markdown state.
 */
export function customTaskTogglePlugin(onToggle?: (index: number) => void): BytemdPlugin {
  return {
    viewerEffect({ markdownBody }) {
      if (!onToggle) return

      const checkboxes = markdownBody.querySelectorAll('input[type="checkbox"]')
      checkboxes.forEach((checkbox) => {
        checkbox.removeAttribute('disabled')
        if (checkbox instanceof HTMLInputElement) {
          checkbox.style.cursor = 'pointer'
        }
      })

      const handleCheckboxClick = (e: Event) => {
        const target = e.target as HTMLInputElement
        if (target && target.tagName === 'INPUT' && target.type === 'checkbox') {
          const allCheckboxes = Array.from(markdownBody.querySelectorAll('input[type="checkbox"]'))
          const index = allCheckboxes.indexOf(target)
          if (index !== -1) {
            // Block browser default toggle and isolate event propagation to prevent page refresh/reloads
            e.preventDefault()
            e.stopPropagation()
            onToggle(index)
          }
        }
      }

      markdownBody.addEventListener('click', handleCheckboxClick)

      return () => {
        markdownBody.removeEventListener('click', handleCheckboxClick)
      }
    }
  }
}
