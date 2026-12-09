import { buttonClass } from '../constants/assignment'
import { employeeName } from '../utils/assignment'
import type { AssignmentRow, KitchenAssignment } from '../types/assignment'

export function AssignmentTable({
  rows,
  disabled,
  onAdd,
  onReplace,
  onRemove,
}: {
  rows: AssignmentRow[]
  disabled: boolean
  onAdd: (row: AssignmentRow) => void
  onReplace: (row: AssignmentRow, assignment: KitchenAssignment) => void
  onRemove: (row: AssignmentRow, assignment: KitchenAssignment) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-4">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th>Trạm bếp</th>
            <th>Trạng thái trạm</th>
            <th>Đầu bếp phụ trách</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.kitchenStationId}
              className="border-t border-slate-100 align-top"
            >
              <td>
                <strong>{row.kitchenStationName}</strong>
                <p className="mt-1 text-xs text-slate-500">
                  {row.kitchenStationCode}
                </p>
              </td>
              <td>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${row.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}
                >
                  {row.isActive ? 'Hoạt động' : 'Ngừng hoạt động'}
                </span>
              </td>
              <td>
                {row.assignments.length > 0 ? (
                  <ul className="space-y-2">
                    {row.assignments.map((item) => (
                      <li
                        key={item.userId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">
                            {employeeName(item.employee)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.employee?.email}
                          </p>
                          {(!item.employee?.isActive ||
                            item.employee.roleId !== 'kitchen') && (
                            <p className="mt-1 text-xs text-amber-800">
                              Cần kiểm tra lại nhân viên phụ trách
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                            disabled={disabled || !row.isActive}
                            onClick={() => onReplace(row, item)}
                          >
                            Đổi người
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                            disabled={disabled}
                            onClick={() => onRemove(row, item)}
                          >
                            Gỡ
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-amber-800">Chưa phân công</span>
                )}
              </td>
              <td>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={disabled || !row.isActive}
                  onClick={() => onAdd(row)}
                >
                  {row.assignments.length > 0 ? 'Thêm đầu bếp' : 'Phân công'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
