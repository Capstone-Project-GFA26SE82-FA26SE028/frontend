export function OperationsRefresh({
  refreshing,
  refresh,
}: {
  updatedAt?: number
  refreshing: boolean
  refresh: () => void
}) {
  return (
    <div className="mb-4 flex justify-end">
      <button
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
        onClick={refresh}
        disabled={refreshing}
      >
        {refreshing ? 'Đang làm mới…' : 'Làm mới'}
      </button>
    </div>
  )
}
