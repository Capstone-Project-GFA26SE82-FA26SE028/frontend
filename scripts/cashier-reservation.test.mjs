import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDateFilterRange,
  buildVietnamIsoTimestamp,
  canStaffCheckIn,
  canStaffConfirmOrReject,
  canStaffModifyConfirmed,
  getReservationDateAndTime,
} from '../src/features/cashier/reservations/utils/reservationHelpers.ts'

test('date filter range spans full Vietnam day in UTC', () => {
  assert.deepEqual(buildDateFilterRange(''), {})
  assert.deepEqual(buildDateFilterRange('2026-12-05'), {
    from: '2026-12-04T17:00:00.000Z',
    to: '2026-12-05T17:00:00.000Z',
  })
})

test('Vietnam date/time round-trip formats accurately', () => {
  const iso = buildVietnamIsoTimestamp('2026-12-05', '18:30')
  assert.equal(iso, '2026-12-05T18:30:00+07:00')
  assert.deepEqual(getReservationDateAndTime(iso), {
    date: '2026-12-05',
    time: '18:30',
  })
})

test('staff reservation action eligibility enforces 30m lead and check-in windows', () => {
  const startAt = '2026-12-05T19:00:00+07:00'
  const holdUntil = '2026-12-05T19:30:00+07:00'

  assert.equal(
    canStaffConfirmOrReject(
      { status: 'Pending', startAt },
      Date.parse('2026-12-05T18:20:00+07:00'),
    ),
    true,
  )
  assert.equal(
    canStaffConfirmOrReject(
      { status: 'Pending', startAt },
      Date.parse('2026-12-05T18:35:00+07:00'),
    ),
    false,
  )

  assert.equal(
    canStaffModifyConfirmed(
      { status: 'Confirmed', startAt },
      Date.parse('2026-12-05T18:30:00+07:00'),
    ),
    true,
  )
  assert.equal(
    canStaffModifyConfirmed(
      { status: 'Confirmed', startAt },
      Date.parse('2026-12-05T18:40:00+07:00'),
    ),
    false,
  )

  assert.equal(
    canStaffCheckIn(
      { status: 'Confirmed', startAt, holdUntil },
      Date.parse('2026-12-05T18:25:00+07:00'),
    ),
    false,
  )
  assert.equal(
    canStaffCheckIn(
      { status: 'Confirmed', startAt, holdUntil },
      Date.parse('2026-12-05T18:45:00+07:00'),
    ),
    true,
  )
  assert.equal(
    canStaffCheckIn(
      { status: 'Confirmed', startAt, holdUntil },
      Date.parse('2026-12-05T19:30:00+07:00'),
    ),
    false,
  )
})
