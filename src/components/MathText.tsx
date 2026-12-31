import katex from 'katex'
import 'katex/dist/katex.min.css'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export default function MathText({ text }: { text: string }) {
  const html = text
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        return katex.renderToString(part.slice(1, -1), { throwOnError: false, output: 'html' })
      }
      return escapeHtml(part)
    })
    .join('')
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}
