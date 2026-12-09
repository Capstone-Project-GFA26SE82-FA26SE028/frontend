import { Icon } from '../../../../components/Icon/Icon'

const OPTION_LINE_RE = /^\d+\s*×/

export function KdsNoteBox({
  note,
  fallback,
  className = '',
}: {
  note?: string
  fallback?: string
  className?: string
}) {
  const lines = (note || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (!lines.length) {
    if (!fallback) return null
    return (
      <p
        className={`rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-medium text-amber-900 ${className}`}
      >
        {fallback}
      </p>
    )
  }

  const noteLines = lines.filter((line) => !OPTION_LINE_RE.test(line))
  const optionLines = lines.filter((line) => OPTION_LINE_RE.test(line))

  return (
    <div
      className={`space-y-2 rounded-xl border border-amber-300/80 bg-amber-50 p-3 text-amber-950 ${className}`}
    >
      {noteLines.length > 0 && (
        <div className="flex items-start gap-2 text-sm font-extrabold">
          <Icon
            name="message"
            size={16}
            className="mt-0.5 shrink-0 text-amber-700"
          />
          <div className="min-w-0 space-y-1 break-words">
            {noteLines.map((line, index) => (
              <p key={`${line}-${index}`}>{line}</p>
            ))}
          </div>
        </div>
      )}

      {optionLines.length > 0 && (
        <ul
          className={`space-y-1 text-xs font-extrabold text-amber-950 ${
            noteLines.length > 0 ? 'border-t border-amber-200/80 pt-2' : ''
          }`}
        >
          {optionLines.map((line, index) => (
            <li
              key={`${line}-${index}`}
              className="flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-white/80 px-2.5 py-1"
            >
              <span className="size-1.5 shrink-0 rounded-full bg-amber-600" />
              <span className="break-words">{line}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
