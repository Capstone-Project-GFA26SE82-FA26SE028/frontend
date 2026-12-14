import { MenuRecommendations } from '../../recommendations/components/MenuRecommendations'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { Icon } from '../../../../components/Icon/Icon'
import { MenuBanner } from '../components/MenuBanner'
import { MenuFilters } from '../components/MenuFilters'
import { DishCard } from '../components/DishCard'
import { DishOptionModal } from '../components/DishOptionModal'
import { useMenu } from '../hooks/useMenu'
import { menuError } from '../api/menuApi'
export function MenuPage() {
  const m = useMenu()
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <>
      <MenuBanner />
      {m.sessionId && <MenuRecommendations sessionId={m.sessionId} onSelectDish={setSelected} /> }
      <section id="thuc-don" className={m.sessionId ? "scroll-mt-28 pt-2" : "scroll-mt-28 pt-8 sm:pt-10"}>
        <MenuFilters
          search={m.search}
          category={m.category}
          sort={m.sort}
          resultCount={m.list.isSuccess ? m.items.length : undefined}
          updating={m.list.isFetching}
          categories={m.categories}
          onSearchChange={m.setSearch}
          onCategoryChange={m.setCategory}
          onSortChange={m.setSort}
        />
        {m.catalogue.isError && m.list.isSuccess && (
          <p role="alert" className="mb-4 text-sm text-amber-800">
            Không thể tải danh mục món.{' '}
            <button
              className="underline"
              onClick={() => void m.catalogue.refetch()}
            >
              Thử lại
            </button>
          </p>
        )}
        {m.list.isPending ? (
          <p role="status" className="panel py-12 text-center">
            Đang tải thực đơn…
          </p>
        ) : m.list.isError ? (
          <div className="panel space-y-4 p-8 text-center">
            <p role="alert" className="text-rose-700">
              {menuError(m.list.error)}
            </p>
            <button
              className="btn-secondary"
              onClick={() => void m.list.refetch()}
            >
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {m.items.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {m.items.map((d) => (
                  <DishCard
                    key={d.itemId}
                    dish={d}
                    onSelect={() => setSelected(d.itemId)}
                  />
                ))}
              </div>
            ) : (
              <div className="panel py-16 text-center">
                <Icon name="search" className="mx-auto text-brand" size={36} />
                <h3 className="mt-4 text-xl font-bold">Không tìm thấy món</h3>
                <p className="mt-2 text-sm text-muted">
                  Thử tên món hoặc danh mục khác.
                </p>
                <button
                  className="btn-secondary mt-5"
                  onClick={() => {
                    m.setSearch('')
                    m.setCategory('')
                  }}
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}
          </>
        )}
      </section>
      {selected && m.sessionId && (
        <DishOptionModal
          key={m.sessionId + selected}
          sessionId={m.sessionId}
          itemId={selected}
          onClose={() => setSelected(null)}
          onAdded={() => toast.success('Đã thêm vào giỏ hàng.')}
        />
      )}
    </>
  )
}
