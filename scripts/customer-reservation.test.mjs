import test from 'node:test'
import assert from 'node:assert/strict'
import { reservationRequest } from '../src/features/customer/reservation/utils/reservationRequest.ts'
import { reservationSchema } from '../src/features/customer/reservation/schemas/reservationSchema.ts'
import {
  canCustomerCancelReservation,
  getTodayOpeningWindow,
  isTimeWithinOpeningWindow,
} from '../src/features/customer/reservation/utils/reservationDisplay.ts'

const values = {
  restaurantId: '20000000-0000-0000-0000-000000000001',
  name: 'Khách kiểm tra', phone: '0901234567', guests: 2,
  date: '2099-01-02', time: '18:30',
}

test('request uses the gateway contract with seconds and Vietnam offset', () => {
  assert.deepEqual(reservationRequest(values), {
    restaurantId: values.restaurantId, requestedAreaId: null,
    contactName: values.name, phone: values.phone, partySize: 2,
    startAt: '2099-01-02T18:30:00+07:00',
  })
})

test('reservation accepts no area and still requires a restaurant, same Vietnam day, and 30m lead time', () => {
  const originalNow = Date.now
  Date.now = () => Date.parse('2099-01-02T17:00:00+07:00')
  try {
    assert.equal(reservationSchema.safeParse(values).success, true)
    assert.equal(reservationSchema.safeParse({ ...values, restaurantId: '' }).success, false)
    assert.equal(reservationSchema.safeParse({ ...values, time: '17:10' }).success, false)
    assert.equal(reservationSchema.safeParse({ ...values, date: '2099-01-03' }).success, false)
    assert.equal(reservationSchema.safeParse({ ...values, date: '2099-01-01' }).success, false)
    assert.equal(reservationSchema.safeParse({ ...values, date: '2099-02-30' }).success, false)
  } finally {
    Date.now = originalNow
  }
})

test('opening hours window computes latest arrival 120m before closing and enforces cancel deadline', () => {
  const now = Date.parse('2026-12-04T19:00:00+07:00') // Friday (dayOfWeek = 5)
  const window = getTodayOpeningWindow(
    [{ dayOfWeek: 5, openAt: '08:00:00', closeAt: '22:30:00' }],
    now,
  )
  assert.ok(window)
  assert.equal(window.openLabel, '08:00')
  assert.equal(window.closeLabel, '22:30')
  assert.equal(window.latestStartLabel, '20:30')
  assert.equal(isTimeWithinOpeningWindow('20:30', window), true)
  assert.equal(isTimeWithinOpeningWindow('21:00', window), false)

  assert.equal(
    canCustomerCancelReservation(
      { status: 'Pending', startAt: '2026-12-04T20:00:00+07:00' },
      now,
    ),
    true,
  )
  assert.equal(
    canCustomerCancelReservation(
      { status: 'Confirmed', startAt: '2026-12-04T19:20:00+07:00' },
      now,
    ),
    false,
  )
  assert.equal(
    canCustomerCancelReservation(
      { status: 'CheckedIn', startAt: '2026-12-04T21:00:00+07:00' },
      now,
    ),
    false,
  )
})
