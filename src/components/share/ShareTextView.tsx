interface ShareTextViewProps {
  content: string
  widthMode?: 'standard' | 'wide' | 'full'
}

export default function ShareTextView({ content, widthMode = 'wide' }: ShareTextViewProps) {
  const textValue = content || ''
  const lines = textValue.split('\n')
  const totalLines = lines.length
  const totalWords = textValue.trim() ? textValue.trim().split(/\s+/).length : 0
  const totalChars = textValue.length

  const widthClass = widthMode === 'standard' 
    ? 'max-w-[800px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1150px] xl:max-w-[1380px]' 
      : 'max-w-[95%]'

  return (
    <div className={`w-full mx-auto my-6 px-4 md:px-8 transition-all duration-300 ease-out ${widthClass}`}>
      <div className="bg-nd-surface paper-shadow rounded-xl border border-nd-border overflow-hidden">
        {/* Monospace content with synchronized line numbers column */}
        <div className="flex font-mono text-[14px] leading-[1.6] select-text">
          {/* Line Numbers Column */}
          <div className="
            py-6 select-none border-r border-nd-border bg-nd-hover/20 text-right pr-4 pl-5 text-nd-text-tertiary/60
            min-w-[55px] font-mono text-[13px]
          ">
            {lines.map((_: any, i: number) => (
              <div key={i} className="h-[22.4px]">{i + 1}</div>
            ))}
          </div>

          {/* Monospace Code/Text */}
          <pre className="
            flex-1 py-6 px-6 overflow-x-auto text-nd-text-primary whitespace-pre-wrap break-all
          ">
            {textValue}
          </pre>
        </div>

        {/* Stats footer */}
        <div className="px-8 py-3.5 border-t border-nd-border bg-nd-surface/50">
          <div className="flex items-center gap-4 text-caption text-nd-text-tertiary">
            <span>Lines: {totalLines}</span>
            <span>Words: {totalWords}</span>
            <span>Chars: {totalChars}</span>
            <span className="ml-auto uppercase font-bold tracking-wider text-[10px]">Plain Text View</span>
          </div>
        </div>
      </div>
    </div>
  )
}
