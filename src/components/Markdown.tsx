import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Renderiza Markdown com segurança (HTML cru é ignorado; links abrem em nova aba). */
export function Markdown({ texto, className = '' }: { texto: string; className?: string }) {
  return (
    <div className={`md ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ a: ({ node: _n, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" /> }}
      >
        {texto}
      </ReactMarkdown>
    </div>
  )
}
