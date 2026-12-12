import type { TakeawayCartLine } from './types/types'

function optionKey(item: TakeawayCartLine) {
  return JSON.stringify(
    [...item.options]
      .sort((a, b) => a.optionId.localeCompare(b.optionId))
      .map((option) => [option.optionId, option.quantity]),
  )
}

export function sameTakeawayCartLine(a: TakeawayCartLine, b: TakeawayCartLine) {
  return (
    a.itemId === b.itemId &&
    (a.note?.trim() || '') === (b.note?.trim() || '') &&
    optionKey(a) === optionKey(b)
  )
}
