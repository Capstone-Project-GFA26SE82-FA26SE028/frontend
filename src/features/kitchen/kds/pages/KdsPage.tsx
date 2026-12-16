import { KdsOperations } from '../components/KdsOperations'
import { KdsFilters } from '../components/KdsFilters'
import { KdsBoard } from '../components/KdsBoard'
import { KdsFeedback } from '../components/KdsFeedback'
import { KdsDishDetailModal } from '../components/KdsDishDetailModal'
import { RecipeModal } from '../components/RecipeModal'
import { useKds } from '../hooks/useKds'
import { useKdsBoard } from '../hooks/useKdsBoard'

export function KdsPage() {
  const { stations, loading, errors, tickets } = useKds()
  const m = useKdsBoard()
  const lateCount = m.active.filter(m.late).length
  const unassigned =
    !loading && !errors.length && stations.length === 0 && tickets.length === 0

  return (
    <div
      className={`text-slate-800 flex flex-col flex-1 min-h-0 overflow-hidden ${
        m.focus
          ? 'fixed inset-0 z-50 bg-slate-100 p-2 sm:p-3'
          : 'h-full w-full'
      }`}
    >
      {/* 1. Thanh điều phối bếp tiện gọn + Đồng hồ + Toàn màn hình (Hợp nhất 1 dòng duy nhất, dễ thấy) */}
      <div className="shrink-0">
        <KdsOperations
          now={m.now}
          focus={m.focus}
          onToggleFocus={() => m.setFocus((value) => !value)}
          lateCount={lateCount}
          showLateOnly={m.filter === 'Long wait'}
          onToggleLate={() => {
            if (m.filter !== 'Long wait') m.setActiveColumn('all')
            m.setFilter(m.filter === 'Long wait' ? 'All' : 'Long wait')
          }}
        />
      </div>

      {/* 2. Thanh điều hướng cho các ô + Bộ lọc & Tìm kiếm (Hợp nhất 1 dòng) */}
      <div className="shrink-0">
        <KdsFilters
          query={m.query}
          setQuery={m.setQuery}
          filter={m.filter}
          setFilter={m.setFilter}
          sort={m.sort}
          setSort={m.setSort}
          lateCount={lateCount}
          activeColumn={m.activeColumn}
          setActiveColumn={m.setActiveColumn}
          orders={m.orders}
        />
      </div>

      {unassigned && (
        <div
          role="status"
          className="mb-2 shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Tài khoản bếp này chưa được phân công vào trạm bếp nào. Vui lòng liên
          hệ Quản lý để được phân công trạm làm việc.
        </div>
      )}

      {/* 3. Bảng KDS Kanban - Chiếm trọn 100% không gian còn lại. Màn hình CỐ ĐỊNH, CHỈ cuộn bên trong mỗi ô */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <KdsBoard
          shown={m.shown}
          active={m.active}
          dishes={m.state.dishes}
          now={m.now}
          late={m.late}
          isFiltered={!!m.query || m.filter !== 'All'}
          activeColumn={m.activeColumn}
          onSelect={m.setSelected}
          onRecipe={m.setRecipeId}
          onTransition={m.act}
        />
      </div>

      {/* Thông báo phản hồi */}
      {m.notice && (
        <KdsFeedback
          message={m.state.feedback?.error ? m.state.feedback.text : m.notice}
          onDismiss={() => m.setNotice('')}
        />
      )}

      {/* Modal chi tiết dòng món */}
      {m.selectedTicket && m.selectedDish && (
        <KdsDishDetailModal
          ticket={m.selectedTicket}
          dish={m.selectedDish}
          pending={m.pending}
          canRemake={m.selectedTaskChannel !== 'Takeaway'}
          onClose={() => m.setSelected('')}
          onRecipe={m.setRecipeId}
          onPriority={(priority) =>
            m.run({ type: 'priority', id: m.selectedTicket!.id, priority })
          }
          onRemake={(reason) =>
            m.run({ type: 'remake', id: m.selectedTicket!.id, reason })
          }
        />
      )}

      {/* Modal xem công thức */}
      {m.recipeDish && (
        <RecipeModal dish={m.recipeDish} onClose={() => m.setRecipeId('')} />
      )}
    </div>
  )
}
