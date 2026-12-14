import { MenuSearch } from './MenuSearch'
import { CategoryTabs } from './CategoryTabs'
import type { MenuCategory } from '../types/types'
export function MenuFilters({
  search,
  category,
  sort,
  resultCount,
  updating,
  categories,
  onSearchChange,
  onCategoryChange,
  onSortChange,
}: {
  search: string
  category: string
  sort: string
  resultCount?: number
  updating: boolean
  categories: MenuCategory[]
  onSearchChange: (v: string) => void
  onCategoryChange: (v: string) => void
  onSortChange: (v: string) => void
}) {
  return (
    <>
      <div className="hidden justify-end md:flex">
        <div className="hidden w-72 md:block">
          <MenuSearch value={search} onChange={onSearchChange} />
        </div>
      </div>
      <div className="sticky top-20 z-10 -mx-5 md:mt-4 bg-cream px-5 py-3 sm:-mx-8 sm:px-8 md:static md:mx-0 md:bg-transparent md:p-0">
        <div className="mb-2 md:hidden">
          <MenuSearch value={search} onChange={onSearchChange} />
        </div>
        <CategoryTabs
          categories={categories}
          value={category}
          onChange={onCategoryChange}
        />
      </div>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-muted">
          {resultCount !== undefined && <>{resultCount} món{updating ? ' · Đang cập nhật…' : ''}</>}
        </p>
        <label className="flex items-center gap-2 text-xs text-muted">
          Sắp xếp
          <select
            aria-label="Sắp xếp thực đơn"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="min-h-11 rounded-lg border border-stone-200 bg-white px-2 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
          >
            <option value="default">Mặc định</option>
            <option value="asc">Giá: thấp đến cao</option>
            <option value="desc">Giá: cao đến thấp</option>
          </select>
        </label>
      </div>
    </>
  )
}
