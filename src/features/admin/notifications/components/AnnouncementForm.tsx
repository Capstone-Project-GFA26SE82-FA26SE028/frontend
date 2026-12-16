import { Modal } from '../../../../components/Modal/Modal'
import { notificationRoles as roles } from '../constants'
import type { Announcement, AnnouncementDraft } from '../types/types'

const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2'

type Editor = { draft: AnnouncementDraft; current?: Announcement }

export function AnnouncementForm({
  edit,
  pending,
  error,
  onChange,
  onSave,
  onClose,
}: {
  edit: Editor
  pending: boolean
  error?: string
  onChange: (edit: Editor) => void
  onSave: (draft: AnnouncementDraft) => void
  onClose: () => void
}) {
  return (
    <Modal
      title={edit.current ? 'Sửa thông báo' : 'Tạo thông báo'}
      onClose={() => {
        if (!pending) onClose()
      }}
    >
      <form
        className="space-y-4 p-5"
        onSubmit={(event) => {
          event.preventDefault()
          const { title, message, allStaff, recipientRoleIds } = edit.draft
          if (
            !title.trim() ||
            !message.trim() ||
            (!allStaff && !recipientRoleIds.length) ||
            pending
          )
            return
          onSave({
            title: title.trim(),
            message: message.trim(),
            allStaff,
            recipientRoleIds: allStaff ? [] : recipientRoleIds,
          })
        }}
      >
        <label className="block">
          Tiêu đề
          <input
            className={field}
            required
            maxLength={200}
            value={edit.draft.title}
            onChange={(event) =>
              onChange({
                ...edit,
                draft: { ...edit.draft, title: event.target.value },
              })
            }
          />
        </label>
        <label className="block">
          Nội dung
          <textarea
            className={field}
            required
            maxLength={2000}
            rows={4}
            value={edit.draft.message}
            onChange={(event) =>
              onChange({
                ...edit,
                draft: { ...edit.draft, message: event.target.value },
              })
            }
          />
        </label>
        <fieldset className="space-y-2">
          <legend className="font-medium">Người nhận</legend>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={edit.draft.allStaff}
              onChange={(event) =>
                onChange({
                  ...edit,
                  draft: { ...edit.draft, allStaff: event.target.checked },
                })
              }
            />{' '}
            Toàn bộ nhân viên
          </label>
          {!edit.draft.allStaff &&
            Object.entries(roles).map(([role, label]) => (
              <label key={role} className="flex gap-2">
                <input
                  type="checkbox"
                  checked={edit.draft.recipientRoleIds.includes(role)}
                  onChange={(event) =>
                    onChange({
                      ...edit,
                      draft: {
                        ...edit.draft,
                        recipientRoleIds: event.target.checked
                          ? [...edit.draft.recipientRoleIds, role]
                          : edit.draft.recipientRoleIds.filter(
                              (id) => id !== role,
                            ),
                      },
                    })
                  }
                />
                {label}
              </label>
            ))}
        </fieldset>
        {error && (
          <p role="alert" className="text-rose-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn-primary"
          disabled={
            pending ||
            !edit.draft.title.trim() ||
            !edit.draft.message.trim() ||
            (!edit.draft.allStaff && !edit.draft.recipientRoleIds.length)
          }
        >
          Lưu bản nháp
        </button>
      </form>
    </Modal>
  )
}
