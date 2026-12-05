import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '../../../../components/Badge/Badge'
import { Icon } from '../../../../components/Icon/Icon'
import { formatCurrency } from '../../../../utils/currency'
import { getLoyaltyMembers, loyaltyError } from '../api/loyaltyApi'

const pageSize = 15
const pointsFmt = new Intl.NumberFormat('vi-VN')
const tierTone = (code: string) =>
  ({ BRONZE: 'bronze', SILVER: 'silver', GOLD: 'gold' } as const)[
    code.trim().toUpperCase() as 'BRONZE' | 'SILVER' | 'GOLD'
  ] || 'green'

export function LoyaltyMembersPanel({ restaurantId }: { restaurantId: string }) {
  const [draftSearch, setDraftSearch] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const members = useQuery({
    queryKey: ['loyalty-members', restaurantId, page, pageSize, search],
    enabled: !!restaurantId,
    queryFn: ({ signal }) => getLoyaltyMembers(restaurantId, page, pageSize, search, signal),
    placeholderData: (previous) => previous,
  })

  const totalCount = members.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  function applySearch(next: string) {
    setSearch(next.trim())
    setPage(1)
  }

  return (
    <section aria-label="Danh sách thành viên tích điểm" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <form
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            applySearch(draftSearch)
          }}
        >
          <div className="relative min-w-0 flex-1 basis-56">
            <input
              type="search"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="Tìm theo SĐT hoặc tên khách hàng…"
              aria-label="Tìm theo SĐT hoặc tên khách hàng"
              className="field w-full"
            />
          </div>
          <button type="submit" className="btn-primary">
            <Icon name="search" size={16} />
            Tìm kiếm
          </button>
          {search && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setDraftSearch('')
                applySearch('')
              }}
            >
              Xóa lọc
            </button>
          )}
        </form>
        <button
          type="button"
          className="btn-secondary"
          disabled={members.isFetching}
          onClick={() => void members.refetch()}
        >
          <Icon name="refresh" size={16} className={members.isFetching ? 'animate-spin' : ''} />
          Làm mới
        </button>
      </div>

      {members.isPending ? (
        <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Đang tải danh sách thành viên…
        </p>
      ) : members.isError ? (
        <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-800">
          {loyaltyError(members.error)}
          <button type="button" className="ml-3 font-semibold underline" onClick={() => void members.refetch()}>
            Thử lại
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
            <span>
              {search ? `Kết quả cho "${search}": ` : 'Tổng cộng: '}
              <strong className="text-slate-700">{pointsFmt.format(totalCount)}</strong> thành viên
            </span>
            <span>
              Trang {page} / {totalPages}
            </span>
          </div>
          {members.data.items.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">
              {search ? 'Không tìm thấy khách hàng thành viên phù hợp.' : 'Chưa có khách hàng thành viên nào.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">Khách hàng</th>
                    <th scope="col" className="px-4 py-3">Số điện thoại</th>
                    <th scope="col" className="px-4 py-3">Hạng</th>
                    <th scope="col" className="px-4 py-3 text-right">Điểm khả dụng</th>
                    <th scope="col" className="px-5 py-3 text-right">Tổng chi tiêu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.data.items.map((member) => (
                    <tr key={member.customerId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-medium text-slate-800">{member.customerName}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{member.normalizedPhone}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={tierTone(member.loyaltyTierCode)}>
                            <Icon name="crown" size={12} />
                            {member.loyaltyTierName}
                          </Badge>
                          {member.discountPercent > 0 && (
                            <span className="text-xs font-medium text-emerald-700">
                              −{member.discountPercent}%
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span className="font-semibold text-emerald-800">
                          {pointsFmt.format(member.availablePoints)} điểm
                        </span>
                        {member.availablePoints > 0 && member.moneyPerRedeemedPoint > 0 && (
                          <span className="block text-xs text-slate-500">
                            ≈ {formatCurrency(member.availablePoints * member.moneyPerRedeemedPoint)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium tabular-nums text-slate-700">
                        {formatCurrency(member.totalSpent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1 || members.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Trang trước
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages || members.isFetching}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
