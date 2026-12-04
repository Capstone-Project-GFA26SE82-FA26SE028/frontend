import { useMemo, useState } from 'react'
import { Badge } from '../../../../components/Badge/Badge'
import { Modal } from '../../../../components/Modal/Modal'
import { cashShiftError } from '../../shifts/api/cashShiftApi'
import { useReservationAvailability } from '../hooks/useCashierReservations'
import type {
  CashierReservation,
  ReservationAreaOption,
} from '../types/types'
import { formatReservationWindow } from '../../../customer/reservation/utils/reservationDisplay'
import {
  buildVietnamIsoTimestamp,
  getReservationDateAndTime,
} from '../utils/reservationHelpers'

type PickerMode = 'confirm' | 'edit'

export function ReservationTablePicker({
  mode,
  reservation,
  areas,
  areasError,
  submitting,
  onClose,
  onConfirm,
  onUpdate,
}: {
  mode: PickerMode
  reservation: CashierReservation
  areas: ReservationAreaOption[]
  areasError?: unknown
  submitting: boolean
  onClose: () => void
  onConfirm: (tableIds: string[]) => Promise<unknown>
  onUpdate: (payload: { startAt: string; tableIds: string[] }) => Promise<unknown>
}) {
  const initialSchedule = getReservationDateAndTime(reservation.startAt)
  const [date, setDate] = useState(initialSchedule.date)
  const [time, setTime] = useState(initialSchedule.time)
  const [areaId, setAreaId] = useState(
    reservation.assignedAreaId ??
      reservation.requestedAreaId ??
      areas[0]?.areaId ??
      '',
  )
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    mode === 'edit' ? [...reservation.assignedTableIds] : [],
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const resolvedAreaId = areaId || areas[0]?.areaId || ''
  const targetStartAt =
    mode === 'edit'
      ? buildVietnamIsoTimestamp(date, time)
      : reservation.startAt
  const validEditTime =
    mode === 'confirm' ||
    (/^\d{4}-\d{2}-\d{2}$/.test(date) && /^\d{2}:\d{2}$/.test(time))

  const availability = useReservationAvailability(
    reservation.restaurantId,
    resolvedAreaId,
    reservation.partySize,
    targetStartAt,
    !!resolvedAreaId && validEditTime,
  )

  const tables = useMemo(
    () => availability.data?.tables ?? [],
    [availability.data?.tables],
  )
  const selectedTables = useMemo(
    () => tables.filter((table) => selectedIds.includes(table.tableId)),
    [selectedIds, tables],
  )
  const selectedCapacity = selectedTables.reduce(
    (sum, table) => sum + table.capacity,
    0,
  )
  const hasEnoughCapacity = selectedCapacity >= reservation.partySize

  function handleAreaChange(nextAreaId: string) {
    setAreaId(nextAreaId)
    setSelectedIds([])
    setErrorMessage(null)
  }

  function toggleTable(tableId: string) {
    setErrorMessage(null)
    setSelectedIds((current) =>
      current.includes(tableId)
        ? current.filter((id) => id !== tableId)
        : [...current, tableId],
    )
  }

  async function handleSubmit() {
    if (!selectedIds.length || !hasEnoughCapacity) return
    setErrorMessage(null)
    try {
      if (mode === 'confirm') {
        await onConfirm(selectedIds)
      } else {
        await onUpdate({ startAt: targetStartAt, tableIds: selectedIds })
      }
      onClose()
    } catch (error) {
      setErrorMessage(cashShiftError(error))
    }
  }

  return (
    <Modal
      size="wide"
      title={
        mode === 'confirm'
          ? 'Xác nhận đặt bàn & gán bàn'
          : 'Đổi giờ hẹn hoặc đổi bàn'
      }
      subtitle={`${reservation.contactName} · ${reservation.partySize} khách · ${formatReservationWindow(reservation.startAt, reservation.endAt)}`}
      onClose={onClose}
    >
      <div className="space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reservation-area-select"
              className="block text-sm font-semibold text-slate-700"
            >
              Khu vực bàn
            </label>
            <select
              id="reservation-area-select"
              className="field mt-1.5 w-full"
              value={resolvedAreaId}
              onChange={(event) => handleAreaChange(event.target.value)}
            >
              {areas.map((area) => (
                <option key={area.areaId} value={area.areaId}>
                  {area.areaName}
                </option>
              ))}
            </select>
            {areasError ? (
              <p role="alert" className="mt-1 text-xs text-rose-700">
                {cashShiftError(areasError)}
              </p>
            ) : !areas.length ? (
              <p className="mt-1 text-xs text-amber-700">
                Nhà hàng chưa có bàn hoạt động nào để gán.
              </p>
            ) : null}
          </div>

          {mode === 'edit' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reservation-edit-date"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Ngày nhận bàn
                </label>
                <input
                  id="reservation-edit-date"
                  type="date"
                  className="field mt-1.5 w-full"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value)
                    setErrorMessage(null)
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="reservation-edit-time"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Giờ đến
                </label>
                <input
                  id="reservation-edit-time"
                  type="time"
                  className="field mt-1.5 w-full"
                  value={time}
                  onChange={(event) => {
                    setTime(event.target.value)
                    setErrorMessage(null)
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <p className="font-semibold text-slate-700">Khung giờ dự kiến</p>
              <p className="mt-1 text-slate-600">
                {formatReservationWindow(reservation.startAt, reservation.endAt)}
              </p>
            </div>
          )}
        </div>

        {availability.isPending ? (
          <p role="status" className="py-6 text-center text-sm text-slate-600">
            Đang kiểm tra bàn trống theo khung giờ…
          </p>
        ) : availability.isError ? (
          <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            {cashShiftError(availability.error)}
          </p>
        ) : availability.data ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
              <span className="text-slate-700">
                Tổng sức chứa khả dụng tại khu vực:{' '}
                <strong className="text-slate-900">
                  {availability.data.availableCapacity} khách
                </strong>
              </span>
              <Badge tone={availability.data.hasEnoughCapacity ? 'green' : 'amber'}>
                {availability.data.hasEnoughCapacity
                  ? `Đủ cho ${reservation.partySize} khách`
                  : `Thiếu chỗ (cần ${reservation.partySize})`}
              </Badge>
            </div>

            {availability.data.reasons.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                {availability.data.reasons.map((reason) => (
                  <p key={reason}>{reason}</p>
                ))}
              </div>
            )}

            {tables.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600">
                Khu vực này hiện chưa có bàn nào.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {tables.map((table) => {
                  const selected = selectedIds.includes(table.tableId)
                  const currentlyAssigned =
                    mode === 'edit' &&
                    reservation.assignedTableIds.includes(table.tableId)
                  const canPick =
                    table.isScheduleAvailable || currentlyAssigned || selected

                  return (
                    <button
                      key={table.tableId}
                      type="button"
                      disabled={!canPick}
                      aria-pressed={selected}
                      onClick={() => toggleTable(table.tableId)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                          : canPick
                            ? 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40'
                            : 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          Bàn {table.tableCode}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {table.capacity} chỗ
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge
                          tone={
                            table.isScheduleAvailable
                              ? 'green'
                              : currentlyAssigned
                                ? 'blue'
                                : 'red'
                          }
                        >
                          {table.isScheduleAvailable
                            ? 'Trống lịch'
                            : currentlyAssigned
                              ? 'Đang gán đơn này'
                              : 'Trùng lịch / bận'}
                        </Badge>
                        {table.cleaningStatus !== 'Clean' && (
                          <Badge tone="amber">{table.cleaningStatus}</Badge>
                        )}
                      </div>
                      {!table.isScheduleAvailable &&
                        !currentlyAssigned &&
                        table.reasons.length > 0 && (
                          <p className="mt-1.5 text-xs text-rose-700">
                            {table.reasons[0]}
                          </p>
                        )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        ) : null}

        {errorMessage && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {errorMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-sm text-slate-700">
            Đã chọn{' '}
            <strong>
              {selectedTables.length} bàn ({selectedCapacity} chỗ)
            </strong>{' '}
            / cần tối thiểu <strong>{reservation.partySize} chỗ</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              disabled={submitting}
              onClick={onClose}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={
                submitting ||
                !selectedIds.length ||
                !hasEnoughCapacity ||
                !validEditTime
              }
              onClick={() => void handleSubmit()}
            >
              {submitting
                ? 'Đang lưu…'
                : mode === 'confirm'
                  ? 'Xác nhận đặt bàn'
                  : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
