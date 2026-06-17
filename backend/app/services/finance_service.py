from app.data import store
from app.services.catalog_service import _spec_with_profit
from app.services.combo_service import _enrich_combo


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
            }
        )
    for combo in store.combos.values():
        try:
            enriched = _enrich_combo(combo)
            lines.append(
                {
                    "type": "combo",
                    "dish_id": enriched["id"],
                    "dish_name": "[套餐] " + enriched["name"],
                    "spec_name": f"{len(enriched['items'])} 件组合",
                    "sale_price": enriched["final_price"],
                    "cost": enriched["total_cost"],
                    "gross_profit": enriched["gross_profit"],
                    "gross_margin": enriched["gross_margin"],
                }
            )
        except Exception:
            continue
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

