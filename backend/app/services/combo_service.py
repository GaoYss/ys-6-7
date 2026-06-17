from fastapi import HTTPException, status

from app.data import store
from app.schemas.combo import ComboCreate, ComboUpdate


def _build_detail_item(item: dict) -> dict:
    spec = store.specifications.get(item["spec_id"])
    if not spec:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Specification {item['spec_id']} not found",
        )
    dish = store.dishes.get(spec["dish_id"])
    if not dish:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Dish {spec['dish_id']} not found",
        )
    spec_cost = round(spec["ingredient_cost"] + spec["packaging_cost"], 2)
    return {
        "id": item["id"],
        "spec_id": item["spec_id"],
        "quantity": item["quantity"],
        "dish_id": dish["id"],
        "dish_name": dish["name"],
        "dish_status": dish["status"],
        "spec_name": spec["name"],
        "spec_sale_price": spec["sale_price"],
        "spec_cost": spec_cost,
        "subtotal_sale": round(spec["sale_price"] * item["quantity"], 2),
        "subtotal_cost": round(spec_cost * item["quantity"], 2),
    }


def _enrich_combo(combo: dict) -> dict:
    detail_items = [_build_detail_item(item) for item in combo["items"]]
    original_total = round(sum(item["subtotal_sale"] for item in detail_items), 2)
    total_cost = round(sum(item["subtotal_cost"] for item in detail_items), 2)
    final_price = round(combo["discount_price"] if combo.get("discount_price") else original_total, 2)
    gross_profit = round(final_price - total_cost, 2)
    gross_margin = round(gross_profit / final_price, 4) if final_price else 0
    risk_items = [
        f"{item['dish_name']}（{item['spec_name']}）"
        for item in detail_items
        if item["dish_status"] != "active"
    ]
    return {
        **combo,
        "items": detail_items,
        "original_total": original_total,
        "total_cost": total_cost,
        "final_price": final_price,
        "gross_profit": gross_profit,
        "gross_margin": gross_margin,
        "has_risk": len(risk_items) > 0,
        "risk_items": risk_items,
    }


def list_combos() -> list[dict]:
    return [_enrich_combo(combo) for combo in store.combos.values()]


def get_combo(combo_id: str) -> dict:
    combo = store.combos.get(combo_id)
    if not combo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Combo not found")
    return _enrich_combo(combo)


def create_combo(payload: ComboCreate) -> dict:
    if not payload.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="套餐至少需要包含一个菜品规格",
        )
    items = [
        {"id": store.new_id("ci"), "spec_id": item.spec_id, "quantity": item.quantity}
        for item in payload.items
    ]
    combo = {
        "id": store.new_id("combo"),
        "name": payload.name,
        "description": payload.description,
        "status": payload.status,
        "discount_price": payload.discount_price,
        "items": items,
    }
    store.combos[combo["id"]] = combo
    return _enrich_combo(combo)


def update_combo(combo_id: str, payload: ComboUpdate) -> dict:
    combo = store.combos.get(combo_id)
    if not combo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Combo not found")
    changes = payload.model_dump(exclude_unset=True)
    if "items" in changes:
        if not changes["items"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="套餐至少需要包含一个菜品规格",
            )
        changes["items"] = [
            {"id": store.new_id("ci"), "spec_id": item["spec_id"], "quantity": item["quantity"]}
            for item in changes["items"]
        ]
    combo.update(changes)
    return _enrich_combo(combo)


def delete_combo(combo_id: str) -> None:
    if combo_id not in store.combos:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Combo not found")
    store.combos.pop(combo_id)
