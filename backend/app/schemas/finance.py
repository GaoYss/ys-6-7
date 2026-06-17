from pydantic import BaseModel


class ProfitLine(BaseModel):
    type: str = "spec"
    dish_id: str
    dish_name: str
    spec_name: str
    sale_price: float
    cost: float
    gross_profit: float
    gross_margin: float
    has_error: bool = False
    error_detail: str = ""


class FinanceSummary(BaseModel):
    active_dishes: int
    active_combos: int = 0
    low_stock_items: int
    pending_purchase_orders: int
    average_margin: float
    estimated_inventory_value: float

