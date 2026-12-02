import { useState } from 'react'
import { Icon } from '../../../../components/Icon/Icon'
import { Modal } from '../../../../components/Modal/Modal'
import { TableOrderUpdates } from './TableOrderUpdates'

export function CustomerNotifications() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-label="Thông báo tại bàn"
        title="Thông báo tại bàn"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-brand transition-colors hover:bg-mint"
      >
        <Icon name="bell" size={20} />
      </button>
      {open && (
        <Modal title="Thông báo tại bàn" onClose={() => setOpen(false)}>
          <TableOrderUpdates onClose={() => setOpen(false)} />
        </Modal>
      )}
    </>
  )
}
