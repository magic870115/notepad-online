import type { BytemdPlugin } from 'bytemd'

export function customMermaidPlugin(): BytemdPlugin {
  let isObserverActive = false
  let observer: MutationObserver | null = null
  let pendingRenderCount = 0

  return {
    viewerEffect({ markdownBody }) {
      const els = markdownBody.querySelectorAll('pre > code.language-mermaid')
      if (els.length === 0) return

      // Dynamically import mermaid to avoid SSR issues
      import('mermaid').then(({ default: mermaid }) => {
        const getMermaidTheme = () => {
          const isDark = document.documentElement.classList.contains('dark')
          return isDark ? 'dark' : 'default'
        }

        // Initialize mermaid with appropriate theme
        mermaid.initialize({
          startOnLoad: false,
          theme: getMermaidTheme(),
          securityLevel: 'loose',
        })

        const renderDiagram = async (el: HTMLElement, source: string, index: number) => {
          const pre = el.parentElement
          if (!pre) return

          // Create a wrapper div
          const container = document.createElement('div')
          container.classList.add('bytemd-mermaid')
          container.dataset.mermaidSource = source
          
          // Basic container styling
          container.style.display = 'flex'
          container.style.justifyContent = 'center'
          container.style.alignItems = 'center'
          container.style.width = '100%'
          container.style.overflowX = 'auto'
          container.style.padding = '1.5rem'
          container.style.backgroundColor = 'var(--color-surface)'
          container.style.border = '1px solid var(--color-border)'
          container.style.borderRadius = '8px'
          container.style.marginTop = '1.5rem'
          container.style.marginBottom = '1.5rem'

          // Replace the <pre> block with our container
          pre.replaceWith(container)

          // Show a subtle loading indicator
          container.innerHTML = '<div style="font-size: 12px; color: var(--color-text-tertiary);">Rendering diagram...</div>'

          // Generate a unique ID
          const id = `mermaid-render-${Date.now()}-${index}-${Math.floor(Math.random() * 10000)}`

          try {
            pendingRenderCount++
            const { svg } = await mermaid.render(id, source)
            container.innerHTML = svg
            
            // Adjust SVG size to prevent stretching
            const svgEl = container.querySelector('svg')
            if (svgEl) {
              svgEl.style.width = 'auto'
              svgEl.style.height = 'auto'
            }
          } catch (err: any) {
            console.error('Mermaid render error:', err)
            
            // Fallback: show error message and the original code block
            const errorDiv = document.createElement('div')
            errorDiv.style.width = '100%'
            errorDiv.style.color = 'oklch(0.58 0.18 20)' // crimson
            errorDiv.style.fontSize = '12px'
            errorDiv.style.marginBottom = '8px'
            errorDiv.textContent = `Failed to render diagram: ${err.message || err}`

            const originalPre = document.createElement('pre')
            originalPre.style.margin = '0'
            originalPre.style.width = '100%'
            const originalCode = document.createElement('code')
            originalCode.textContent = source
            originalPre.appendChild(originalCode)

            container.innerHTML = ''
            container.style.flexDirection = 'column'
            container.style.alignItems = 'flex-start'
            container.appendChild(errorDiv)
            container.appendChild(originalPre)
          } finally {
            pendingRenderCount--
          }
        }

        // Render all mermaid nodes
        els.forEach((el, index) => {
          const source = el.textContent || ''
          renderDiagram(el as HTMLElement, source, index)
        })

        // Setup MutationObserver to watch for dark mode class toggles on <html>
        if (typeof window !== 'undefined' && !isObserverActive) {
          isObserverActive = true
          
          const handleThemeChange = async () => {
            // Wait until any active rendering completes to avoid collisions
            if (pendingRenderCount > 0) {
              setTimeout(handleThemeChange, 100)
              return
            }

            // Re-initialize mermaid with the updated theme
            const theme = getMermaidTheme()
            mermaid.initialize({
              startOnLoad: false,
              theme,
              securityLevel: 'loose',
            })

            // Find all rendered diagrams and re-render them with new theme
            const renderedContainers = markdownBody.querySelectorAll('div.bytemd-mermaid')
            renderedContainers.forEach(async (container, idx) => {
              const htmlContainer = container as HTMLDivElement
              const source = htmlContainer.dataset.mermaidSource
              if (!source) return

              const id = `mermaid-re-render-${Date.now()}-${idx}-${Math.floor(Math.random() * 10000)}`
              try {
                pendingRenderCount++
                const { svg } = await mermaid.render(id, source)
                htmlContainer.innerHTML = svg
                const svgEl = htmlContainer.querySelector('svg')
                if (svgEl) {
                  svgEl.style.width = 'auto'
                  svgEl.style.height = 'auto'
                }
              } catch (err) {
                // If it fails during theme change re-render, keep previous SVG content
                console.error('Mermaid theme change render error:', err)
              } finally {
                pendingRenderCount--
              }
            })
          }

          observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
              if (mutation.attributeName === 'class') {
                handleThemeChange()
                break
              }
            }
          })

          observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
          })
        }
      }).catch((err) => {
        console.error('Failed to load mermaid library:', err)
      })

      // Clean up the observer when viewer effect is destroyed
      return () => {
        if (observer) {
          observer.disconnect()
          observer = null
          isObserverActive = false
        }
      }
    },
  }
}
