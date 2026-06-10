import type { SpreadsheetData } from '../../types'

interface ShareExcelViewProps {
  content: SpreadsheetData
  widthMode?: 'standard' | 'wide' | 'full'
}

export default function ShareExcelView({ content, widthMode = 'wide' }: ShareExcelViewProps) {
  const { headers, rows } = content

  const widthClass = widthMode === 'standard' 
    ? 'max-w-[900px]' 
    : widthMode === 'wide' 
      ? 'max-w-[1250px] xl:max-w-[1450px]' 
      : 'max-w-[95%]'

  return (
    <div className={`w-full mx-auto my-0 px-0 sm:px-4 md:px-6 transition-all duration-300 ease-out flex-1 flex flex-col ${widthClass}`}>
      <div className="bg-nd-surface rounded-none sm:rounded-xl overflow-hidden shadow-none sm:shadow-nd-lg border-0 sm:border border-nd-border flex-1 flex flex-col justify-between">
        {/* Readonly cell grid */}
        <div className="w-full overflow-x-auto flex-1 max-h-[calc(100vh-240px)]">
          <table className="w-full border-collapse text-[13px] text-nd-text-primary select-text">
            {/* Headers */}
            <thead>
              <tr className="bg-nd-hover/60 border-b border-nd-border">
                {/* Index col header */}
                <th className="
                  w-12 py-2 px-3 border-r border-nd-border
                  text-center font-bold text-nd-text-tertiary select-none
                ">
                  #
                </th>
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className="
                      py-2.5 px-4 border-r border-nd-border text-left font-bold text-nd-text-secondary whitespace-nowrap
                      last:border-r-0 min-w-[120px]
                    "
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            {/* Body */}
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="
                    border-b border-nd-border last:border-b-0
                    hover:bg-nd-hover/20 transition-colors duration-100
                  "
                >
                  {/* Row index indicator */}
                  <td className="
                    py-2 px-3 border-r border-nd-border bg-nd-hover/30
                    text-center font-semibold text-nd-text-tertiary select-none
                  ">
                    {rIdx + 1}
                  </td>
                  {row.map((val, cIdx) => (
                    <td
                      key={cIdx}
                      className="
                        py-2 px-4 border-r border-nd-border last:border-r-0 whitespace-nowrap
                        font-normal
                      "
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Info footer */}
        <div className="px-4 py-3 sm:px-5 sm:py-3 border-t border-nd-border bg-nd-surface/50 flex items-center justify-between">
          <span className="text-caption text-nd-text-tertiary">
            {rows.length} rows × {headers.length} columns
          </span>
          <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            Read-only Excel Sheet
          </span>
        </div>
      </div>
    </div>
  )
}
