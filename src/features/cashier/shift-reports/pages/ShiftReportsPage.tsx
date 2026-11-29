import { useState } from 'react'
import { useAppSelector } from '../../../../app/hooks'
import { Modal } from '../../../../components/Modal/Modal'
import {
  Pagination,
  PAGE_SIZE,
} from '../../../../components/Pagination/Pagination'
import { formatCurrency } from '../../../../utils/currency'
import { useShiftReports } from '../hooks/useShiftReports'
import type { ShiftReport } from '../types/types'

export function ShiftReportsPage() {
  const user = useAppSelector((state) => state.auth.session?.user)
  const restaurantId = user?.restaurantId
  if (!restaurantId)
    return <p role="alert">Tài khoản chưa được gán nhà hàng.</p>

  return (
    <ShiftReports
      key={`${user.userId}:${restaurantId}`}
      restaurantId={restaurantId}
      userId={user.userId}
    />
  )
}

function ShiftReports({
  restaurantId,
  userId,
}: {
  restaurantId: string
  userId: string
}) {
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ShiftReport | null>(null)
  const reports = useShiftReports(restaurantId, userId, page)

  return (
    <section className="w-full max-w-6xl self-start overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <header className="border-b border-slate-100 p-5">
        <h1 className="text-xl font-bold">Báo cáo ca</h1>
      </header>
      {reports.isPending ? (
        <p className="p-5" role="status">
          Đang tải báo cáo ca…
        </p>
      ) : reports.isError ? (
        <div className="space-y-3 p-5">
          <p role="alert" className="text-rose-700">
            Không thể tải báo cáo ca.
          </p>
          <button
            type="button"
            className="btn-secondary"
            disabled={reports.isFetching}
            onClick={() => void reports.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          {reports.data.items.length ? (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-left">
                      Đóng ca lúc
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Tiền dự kiến
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Tiền kiểm đếm
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Chênh lệch
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      Chi tiết
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.data.items.map((report) => (
                    <tr key={report.shiftReportId}>
                      <td className="px-5 py-3">
                        {new Date(report.closedAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {formatCurrency(report.expectedCash)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {formatCurrency(report.actualCash)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold">
                        {formatCurrency(report.difference)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setSelected(report)}
                        >
                          Xem
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-5 text-slate-500">
              {page === 1
                ? 'Chưa có báo cáo ca đã đóng.'
                : 'Không có báo cáo trên trang này.'}
            </p>
          )}
          {(reports.data.totalCount > PAGE_SIZE || page > 1) && (
            <Pagination
              page={page}
              total={reports.data.totalCount}
              onPage={setPage}
            />
          )}
        </>
      )}
      {selected && (
        <Modal
          title="Chi tiết báo cáo ca"
          closeLabel="Đóng"
          onClose={() => setSelected(null)}
        >
          <div className="space-y-4 p-5">
            <p className="text-sm text-slate-600">
              Đóng ca lúc {new Date(selected.closedAt).toLocaleString('vi-VN')}
            </p>
            <dl className="divide-y divide-slate-100 text-sm">
              {[
                ['Tiền mặt dự kiến', selected.expectedCash],
                ['Tiền mặt kiểm đếm', selected.actualCash],
                ['Chênh lệch', selected.difference],
                ['Tiền mặt bàn giao', selected.cashHandleOver],
                ['Tiền mặt còn lại', selected.remainingCash],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt>{label}</dt>
                  <dd className="font-semibold">
                    {formatCurrency(Number(value))}
                  </dd>
                </div>
              ))}
            </dl>
            {selected.differenceReason && (
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold">Lý do chênh lệch</p>
                <p className="mt-1 whitespace-pre-wrap break-words">
                  {selected.differenceReason}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </section>
  )
}
