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
  const unassigned =
    !loading && !errors.length && stations.length === 0 && tickets.length === 0

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden text-slate-800">
      {/* 1. Thanh lọc trạng thái & tìm kiếm */}
      <div className="shrink-0">
        <KdsFilters
          query={m.query}
          setQuery={m.setQuery}
          filter={m.filter}
          setFilter={m.setFilter}
          sort={m.sort}
          setSort={m.setSort}
          active={m.active}
          activeColumn={m.activeColumn}
          setActiveColumn={m.setActiveColumn}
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

      {/* 3. Bảng KDS 1 khung chung - thẻ món xếp ngang rồi xuống dòng */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <KdsBoard
          tickets={m.shownTickets}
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
