export const kdsColumns = [
  {
    status: 'Pending',
    title: 'Chờ chế biến',
    icon: 'clipboard',
    tone: 'waiting',
  },
  {
    status: 'Cooking',
    title: 'Đang chế biến',
    icon: 'fire',
    tone: 'cooking',
  },
  {
    status: 'Ready',
    title: 'Sẵn sàng',
    icon: 'service',
    tone: 'ready',
  },
  {
    status: 'Hold',
    title: 'Tạm hoãn',
    icon: 'clock',
    tone: 'hold',
  },
] as const

export const kdsPriorityPresets = [
  { label: 'Thường', val: 0 },
  { label: 'Ưu tiên', val: 10 },
  { label: 'Khẩn cấp', val: 50 },
] as const

export const kdsRemakePresets = [
  'Cháy / quá lửa',
  'Đổ / rơi món',
  'Sai định lượng',
  'Khách đổi yêu cầu',
] as const

export const kdsToneStyles = {
  waiting: {
    column: 'border-slate-200/90 bg-slate-50/70',
    header: 'bg-gradient-to-r from-slate-700 to-slate-800 text-white shadow-sm',
    badge: 'bg-slate-100 text-slate-800 border border-slate-300/80',
    card: 'border-slate-300 bg-white',
    divider: 'border-slate-200/80',
    actionBtn: 'bg-slate-900 hover:bg-slate-800',
    dot: 'bg-slate-500',
    ring: 'hover:ring-slate-500',
  },
  cooking: {
    column: 'border-sky-200/80 bg-sky-50/40',
    header: 'bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-sm',
    badge: 'bg-sky-100 text-sky-900 border border-sky-300/80',
    card: 'border-sky-300 bg-sky-50/80',
    divider: 'border-sky-200/70',
    actionBtn: 'bg-sky-600 hover:bg-sky-700',
    dot: 'bg-sky-500',
    ring: 'hover:ring-sky-500',
  },
  ready: {
    column: 'border-emerald-200/80 bg-emerald-50/40',
    header: 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-sm',
    badge: 'bg-emerald-100 text-emerald-900 border border-emerald-300/80',
    card: 'border-emerald-300 bg-emerald-50/80',
    divider: 'border-emerald-200/70',
    actionBtn: 'bg-emerald-600 hover:bg-emerald-700',
    dot: 'bg-emerald-500',
    ring: 'hover:ring-emerald-500',
  },
  hold: {
    column: 'border-violet-200/80 bg-violet-50/40',
    header: 'bg-gradient-to-r from-violet-600 to-violet-700 text-white shadow-sm',
    badge: 'bg-violet-100 text-violet-900 border border-violet-300/80',
    card: 'border-violet-300 bg-violet-50/80',
    divider: 'border-violet-200/70',
    actionBtn: 'bg-violet-600 hover:bg-violet-700',
    dot: 'bg-violet-500',
    ring: 'hover:ring-violet-500',
  },
} as const
