import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getLoyaltyMembers } from '../api/loyaltyMembersApi'

const pageSize = 15

export function useLoyaltyMembers(restaurantId: string) {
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

  return { draftSearch, setDraftSearch, search, page, setPage, members, totalCount, totalPages, applySearch }
}
