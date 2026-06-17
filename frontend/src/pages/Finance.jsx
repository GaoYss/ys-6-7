import { useState } from 'react'
import { MetricCard } from '../components/MetricCard.jsx'

export function Finance({ profitReport, summary }) {
  const [filter, setFilter] = useState('all')

  const filtered = filter === 'all'
    ? profitReport
    : profitReport.filter((line) => line.type === filter)

  const totalProfit = filtered.reduce((sum, item) => sum + item.gross_profit, 0)
  const totalRevenue = filtered.reduce((sum, item) => sum + item.sale_price, 0)
  const totalCost = filtered.reduce((sum, item) => sum + item.cost, 0)
  const avgMargin = filtered.length > 0 ? totalProfit / totalRevenue : 0

  const specCount = profitReport.filter((l) => l.type === 'spec').length
  const comboCount = profitReport.filter((l) => l.type === 'combo').length

  return (
    <div className="page-grid">
      <section className="metrics">
        <MetricCard
          label={`销售额${filter !== 'all' ? `（${filter === 'spec' ? '单品' : '套餐'}）` : ''}`}
          value={`¥${totalRevenue.toFixed(1)}`}
          helper={`单品 ${specCount} 条 · 套餐 ${comboCount} 条`}
        />
        <MetricCard label="成本合计" value={`¥${totalCost.toFixed(1)}`} helper="原料、包装与损耗" />
        <MetricCard label="毛利合计" value={`¥${totalProfit.toFixed(1)}`} helper="售价减当前标准成本" />
        <MetricCard
          label="平均毛利率"
          value={`${Math.round(avgMargin * 100)}%`}
          helper={filter === 'all' ? '全规格+套餐' : (filter === 'spec' ? '仅单品规格' : '仅套餐')}
        />
      </section>

      <section className="panel">
        <div className="section-title">
          <h2>成本利润核算</h2>
          <div className="filter-tabs">
            <button
              type="button"
              className={filter === 'all' ? 'tab-active' : ''}
              onClick={() => setFilter('all')}
            >
              全部 ({profitReport.length})
            </button>
            <button
              type="button"
              className={filter === 'spec' ? 'tab-active' : ''}
              onClick={() => setFilter('spec')}
            >
              单品规格 ({specCount})
            </button>
            <button
              type="button"
              className={filter === 'combo' ? 'tab-active' : ''}
              onClick={() => setFilter('combo')}
            >
              套餐 ({comboCount})
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>类型</th>
                <th>菜品/套餐</th>
                <th>规格/组合</th>
                <th>售价</th>
                <th>成本</th>
                <th>毛利</th>
                <th>毛利率</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((line) => {
                const rowClass = line.has_error ? 'error-row' : (line.type === 'combo' ? 'combo-row' : '')
                return (
                  <tr key={`${line.type}-${line.dish_id}-${line.spec_name}`} className={rowClass}>
                    <td>
                      <span className={`type-tag type-${line.type}`}>
                        {line.type === 'combo' ? '套餐' : '单品'}
                      </span>
                    </td>
                    <td>
                      <strong>{line.dish_name}</strong>
                      {line.has_error && (
                        <span className="error-detail">⚠️ {line.error_detail}</span>
                      )}
                    </td>
                    <td>{line.spec_name}</td>
                    <td>¥{line.sale_price}</td>
                    <td>¥{line.cost}</td>
                    <td>¥{line.gross_profit}</td>
                    <td>
                      <div className="margin-cell">
                        <span style={{ width: `${Math.round(line.gross_margin * 100)}%` }} />
                        <b>{Math.round(line.gross_margin * 100)}%</b>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
