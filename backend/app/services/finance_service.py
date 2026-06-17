from app.data import store
from app.services.catalog_service import _spec_with_profit


def _combo_profit_line(combo: dict) -> dict:
    items_total_sale = 0.0
    items_total_cost = 0.0
    missing_items = []
    valid_items_count = 0

    for item in combo["items"]:
        spec = store.specifications.get(item["spec_id"])
        if not spec:
            missing_items.append(f"规格ID:{item['spec_id']}(已删除)")
            continue
        dish = store.dishes.get(spec["dish_id"])
        if not dish:
            missing_items.append(f"{spec['name']}(菜品已删除)")
            continue
        spec_cost = spec["ingredient_cost"] + spec["packaging_cost"]
        items_total_sale += spec["sale_price"] * item["quantity"]
        items_total_cost += spec_cost * item["quantity"]
        valid_items_count += 1

    original_total = round(items_total_sale, 2)
    total_cost = round(items_total_cost, 2)
    final_price = round(combo.get("discount_price") or original_total, 2)
    gross_profit = round(final_price - total_cost, 2)
    gross_margin = round(gross_profit / final_price, 4) if final_price else 0

    has_error = len(missing_items) > 0
    error_msg = ", ".join(missing_items) if has_error else ""

    return {
        "type": "combo",
        "dish_id": combo["id"],
        "dish_name": "[套餐] " + combo["name"],
        "spec_name": f"{valid_items_count}/{len(combo['items'])} 件组合",
        "sale_price": final_price,
        "cost": total_cost,
        "gross_profit": gross_profit,
        "gross_margin": gross_margin,
        "has_error": has_error,
        "error_detail": error_msg,
    }


def profit_report() -> list[dict]:
    lines = []
    for spec in store.specifications.values():
        dish = store.dishes.get(spec["dish_id"])
        if not dish:
            continue
        enriched = _spec_with_profit(spec)
        lines.append(
            {
                "type": "spec",
                "dish_id": dish["id"],
                "dish_name": dish["name"],
                "spec_name": enriched["name"],
                "sale_price": enriched["sale_price"],
                "cost": round(enriched["ingredient_cost"] + enriched["packaging_cost"], 2),
                "gross_profit": enriched["gross_profit"],
                "gross_margin": enriched["gross_margin"],
                "has_error": False,
                "error_detail": "",
            }
        )
    for combo in store.combos.values():
        line = _combo_profit_line(combo)
        lines.append(line)
    return lines


def summary() -> dict:
    margins = [line["gross_margin"] for line in profit_report()]
    low_stock = [
        item
        for item in store.ingredients.values()
        if item["stock_qty"] <= item["safety_stock"]
    ]
    pending_orders = [
        order
        for order in store.purchase_orders.values()
        if order["status"] in {"draft", "ordered"}
    ]
    inventory_value = sum(item["stock_qty"] * item["avg_price"] for item in store.ingredients.values())
    active_combos = len([c for c in store.combos.values() if c.get("status") == "active"])
    return {
        "active_dishes": len([dish for dish in store.dishes.values() if dish["status"] == "active"]),
        "active_combos": active_combos,
        "low_stock_items": len(low_stock),
        "pending_purchase_orders": len(pending_orders),
        "average_margin": round(sum(margins) / len(margins), 4) if margins else 0,
        "estimated_inventory_value": round(inventory_value, 2),
    }

