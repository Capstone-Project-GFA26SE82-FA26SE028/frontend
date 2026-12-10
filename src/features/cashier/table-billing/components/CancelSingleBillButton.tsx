import { useState, type ReactNode } from 'react'
import { Modal } from '../../../../components/Modal/Modal'

export function CancelSingleBillButton({
  onConfirm,
  extraItems,
}: {
  onConfirm: () => void
  extraItems?: ReactNode
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <details className="relative shrink-0" onKeyDown={(event) => {
        if (event.key === 'Escape') event.currentTarget.open = false
      }}>
        <summary aria-label="Thao tác hóa đơn" title="Thao tác hóa đơn"
          className="grid size-9 cursor-pointer list-none place-items-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-lg leading-none">⋮</span>
        </summary>
        <div className="absolute right-0 z-10 mt-1 w-max min-w-44 space-y-1 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-md">
          {extraItems}
          <button type="button" className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
            onClick={(event) => {
              const menu = event.currentTarget.closest('details')
              if (menu) menu.open = false
              setConfirming(true)
            }}>
            Hủy lập hóa đơn
          </button>
        </div>
      </details>
      {confirming && (
        <Modal title="Hủy lập hóa đơn" onClose={() => setConfirming(false)}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-slate-600">
              Bàn sẽ quay về Tạm tính để lập hóa đơn mới. Nếu có VietQR, hệ thống sẽ kiểm tra giao dịch trước khi hủy.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>Quay lại</button>
              <button type="button" className="btn-primary" onClick={() => {
                setConfirming(false)
                onConfirm()
              }}>Xác nhận hủy</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
