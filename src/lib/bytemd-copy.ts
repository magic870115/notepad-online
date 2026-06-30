import type { BytemdPlugin } from 'bytemd'

export function customCopyPlugin(): BytemdPlugin {
  return {
    viewerEffect({ markdownBody }) {
      const pres = markdownBody.querySelectorAll('pre')
      
      pres.forEach((pre) => {
        // Skip if copy button already exists or if it's a mermaid rendering container
        if (pre.querySelector('.code-copy-button') || pre.classList.contains('bytemd-mermaid')) {
          return
        }

        const code = pre.querySelector('code')
        if (!code) return

        const button = document.createElement('button')
        button.classList.add('code-copy-button')
        button.type = 'button'
        button.ariaLabel = 'Copy code'
        
        // Inline SVG for copy icon (Lucide Copy style)
        button.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        `

        button.addEventListener('click', () => {
          const text = code.innerText || ''
          navigator.clipboard.writeText(text).then(() => {
            button.classList.add('copied')
            // Inline SVG for checkmark icon (Lucide Check style)
            button.innerHTML = `
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            `
            
            setTimeout(() => {
              button.classList.remove('copied')
              button.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              `
            }, 2000)
          }).catch(err => {
            console.error('Failed to copy code snippet:', err)
          })
        })

        pre.appendChild(button)
      })
    }
  }
}
