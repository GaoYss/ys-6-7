import { useMemo, useState } from 'react'
import { AlertTriangle, Minus, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { api } from '../api/client.js'
import { EmptyState } from '../components/EmptyState.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'

const emptyItem = { spec_id: '', quantity: 1 }

const emptyForm = {
  name: '',
  description: '',
  status: 'active',
  discount_price: '',
  items: [{ ...emptyItem }],
}

function dishStatusBadgeClass(status) {
  if (status === 'active') return 'spec-item-ok'
  return 'spec-item-risk'
}

export function Combos({ combos, dishes, specifications, refresh }) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const specList = useMemo(() => {
    return specifications.map((spec) => {
      const dish = dishes.find((d) => d.id === spec.dish_id)
      return {
        ...spec,
        dish_name: dish?.name || '未知菜品',
        dish_status: dish?.status || 'paused',
      }
    })
  }, [specifications, dishes])

  const preview = useMemo(() => {
    let original_total = 0
    let total_cost = 0
    const risk_items = []
    form.items.forEach((item) => {
      const spec = specList.find((s) => s.id === item.spec_id)
      if (spec) {
        const spec_cost = spec.ingredient_cost + spec.packaging_cost
        original_total += spec.sale_price * item.quantity
        total_cost += spec_cost * item.quantity
        if (spec.dish_status !== 'active') {
          risk_items.push(`${spec.dish_name}（${spec.name}）`)
        }
      }
    })
    original_total = Number(original_total.toFixed(2))
    total_cost = Number(total_cost.toFixed(2))
    const final_price = form.discount_price ? Number(form.discount_price) : original_total
    const gross_profit = Number((final_price - total_cost).toFixed(2))
    const gross_margin = final_price > 0 ? gross_profit / final_price : 0
    return { original_total, total_cost, final_price, gross_profit, gross_margin, risk_items }
  }, [form, specList])

  const updateField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }))

  const updateItem = (idx, field, value) =>
    setForm((current) => {
      const items = [...current.items]
      items[idx] = { ...items[idx], [field]: value }
      return { ...current, items }
    })

  const addItem = () =>
    setForm((current) => ({ ...current, items: [...current.items, { ...emptyItem }] }))

  const removeItem = (idx) =>
    setForm((current) => {
      if (current.items.length <= 1) return current
      const items = current.items.filter((_, i) => i !== idx)
      return { ...current, items }
    })

  const startEdit = (combo) => {
    setEditingId(combo.id)
    setForm({
      name: combo.name,
      description: combo.description,
      status: combo.status,
      discount_price: combo.discount_price ?? '',
      items: combo.items.map((it) => ({ spec_id: it.spec_id, quantity: it.quantity })),
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm)
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    const payload = {
      name: form.name,
      description: form.description,
      status: form.status,
      discount_price: form.discount_price ? Number(form.discount_price) : null,
      items: form.items
        .filter((item) => item.spec_id)
        .map((item) => ({ spec_id: item.spec_id, quantity: Number(item.quantity) })),
    }
    if (editingId) {
      await api.updateCombo(editingId, payload)
    } else {
      await api.createCombo(payload)
    }
    setEditingId(null)
    setForm(emptyForm)
    setSaving(false)
    refresh()
  }

  const toggleStatus = async (combo) => {
    if (editingId === combo.id) return
    await api.updateCombo(combo.id, { status: combo.status === 'active' ? 'paused' : 'active' })
    refresh()
  }

  const remove = async (combo) => {
    if (editingId === combo.id) return
    await api.deleteCombo(combo.id)
    refresh()
  }

  const formTitle = editingId ? '编辑套餐' : '新建套餐'

  return (
    <div className="two-column">
      <section className="panel">
        <div className="section-title">
          <h2>套餐管理</h2>
          <span>{combos.length} 个套餐</span>
        </div>
        {combos.length === 0 ? (
          <EmptyState text="还没有套餐" />
        ) : (
          <div className="card-grid">
            {combos.map((combo) => (
              <article
                className={`combo-card ${combo.has_risk ? 'has-risk' : ''} ${editingId === combo.id ? 'is-editing' : ''}`}
                key={combo.id}
              >
                <header>
                  <div>
                    <StatusBadge value={combo.status} />
                    <h3>{combo.name}</h3>
                  </div>
                  <div className="card-actions">
                    {editingId !== combo.id && (
                      <button className="icon-only" type="button" onClick={() => startEdit(combo)} title="编辑套餐">
                        <Pencil size={15} />
                      </button>
                    )}
                    <button
                      className="danger icon-only"
                      onClick={() => remove(combo)}
                      type="button"
                      title="删除套餐"
                      disabled={editingId === combo.id}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </header>
                {combo.description && <p className="combo-desc">{combo.description}</p>}
                {combo.has_risk && (
                  <div className="risk-warning">
                    <AlertTriangle size={14} />
                    <div>
                      <strong>风险提示</strong>
                      <small>以下菜品已下架或暂停，可能影响套餐销售：</small>
                      <ul>
                        {combo.risk_items.map((name, i) => (
                          <li key={i}>{name}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                <ul className="combo-items">
                  {combo.items.map((item) => (
                    <li key={item.id} className={dishStatusBadgeClass(item.dish_status)}>
                      <span className="item-name">
                        {item.dish_name} · {item.spec_name}
                        <small>×{item.quantity}</small>
                      </span>
                      <span className="item-subtotal">¥{item.subtotal_sale}</span>
                    </li>
                  ))}
                </ul>
                <dl className="combo-summary">
                  <div>
                    <dt>原价合计</dt>
                    <dd>¥{combo.original_total}</dd>
                  </div>
                  {combo.discount_price && (
                    <div>
                      <dt>套餐价</dt>
                      <dd className="discount">¥{combo.final_price}</dd>
                    </div>
                  )}
                  <div>
                    <dt>总成本</dt>
                    <dd>¥{combo.total_cost}</dd>
                  </div>
                  <div>
                    <dt>毛利</dt>
                    <dd>¥{combo.gross_profit}</dd>
                  </div>
                  <div>
                    <dt>毛利率</dt>
                    <dd>{Math.round(combo.gross_margin * 100)}%</dd>
                  </div>
                </dl>
                <button
                  className={combo.status === 'active' ? '' : 'primary'}
                  type="button"
                  onClick={() => toggleStatus(combo)}
                  disabled={editingId === combo.id}
                >
                  {combo.status === 'active' ? '暂停销售' : '启用销售'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel side-panel">
        <div className="section-title">
          <h2>{formTitle}</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            {editingId && (
              <button className="icon-only" type="button" onClick={cancelEdit} title="取消编辑">
                <X size={16} />
              </button>
            )}
            <Plus size={18} />
          </div>
        </div>
        <form className="form" onSubmit={submit}>
          <label>
            套餐名称
            <input value={form.name} onChange={(e) => updateField('name', e.target.value)} required />
          </label>
          <label>
            套餐描述
            <textarea
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              rows="3"
            />
          </label>
          <label>
            状态
            <select value={form.status} onChange={(e) => updateField('status', e.target.value)}>
              <option value="active">在售</option>
              <option value="paused">暂停</option>
            </select>
          </label>
          <label>
            套餐售价（留空按原价合计）
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.discount_price}
              onChange={(e) => updateField('discount_price', e.target.value)}
              placeholder="可选，设置后作为套餐优惠价"
            />
          </label>

          <div className="items-editor">
            <div className="items-editor-title">
              <strong>套餐菜品规格</strong>
              <button className="icon-only" type="button" onClick={addItem} title="添加">
                <Plus size={15} />
              </button>
            </div>
            {form.items.map((item, idx) => {
              const spec = specList.find((s) => s.id === item.spec_id)
              const hasRisk = spec && spec.dish_status !== 'active'
              return (
                <div className="item-row" key={idx}>
                  <select
                    value={item.spec_id}
                    onChange={(e) => updateItem(idx, 'spec_id', e.target.value)}
                    required
                  >
                    <option value="">选择规格</option>
                    {specList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.dish_name} - {s.name} (¥{s.sale_price})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                    className="qty-input"
                  />
                  {form.items.length > 1 && (
                    <button
                      className="icon-only danger"
                      type="button"
                      onClick={() => removeItem(idx)}
                      title="移除"
                    >
                      <Minus size={15} />
                    </button>
                  )}
                  {hasRisk && <span className="risk-dot" title="该菜品已下架">!</span>}
                </div>
              )
            })}
          </div>

          {preview.risk_items.length > 0 && (
            <div className="risk-warning">
              <AlertTriangle size={14} />
              <div>
                <strong>风险提示</strong>
                <small>以下菜品已下架或暂停：</small>
                <ul>
                  {preview.risk_items.map((name, i) => (
                    <li key={i}>{name}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="preview-block">
            <div><span>原价合计</span><b>¥{preview.original_total}</b></div>
            <div><span>成本合计</span><b>¥{preview.total_cost}</b></div>
            <div className="final"><span>套餐售价</span><b>¥{preview.final_price}</b></div>
            <div><span>毛利</span><b>¥{preview.gross_profit}</b></div>
            <div><span>毛利率</span><b>{Math.round(preview.gross_margin * 100)}%</b></div>
          </div>

          <button className="primary" type="submit" disabled={saving}>
            <Save size={16} />
            <span>{saving ? '保存中' : (editingId ? '更新套餐' : '保存套餐')}</span>
          </button>
        </form>
      </section>
    </div>
  )
}
