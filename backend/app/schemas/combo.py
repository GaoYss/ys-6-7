from pydantic import BaseModel, Field


class ComboItemBase(BaseModel):
    spec_id: str
    quantity: int = Field(gt=0, description="数量")


class ComboItemCreate(ComboItemBase):
    pass


class ComboItemUpdate(BaseModel):
    spec_id: str | None = None
    quantity: int | None = Field(default=None, gt=0)


class ComboItem(ComboItemBase):
    id: str


class ComboBase(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=300)
    status: str = Field(default="active", pattern="^(active|paused)$")
    discount_price: float | None = Field(default=None, gt=0, description="套餐折扣售价，为空则按各规格原价合计")


class ComboCreate(ComboBase):
    items: list[ComboItemCreate]


class ComboUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    description: str | None = Field(default=None, max_length=300)
    status: str | None = Field(default=None, pattern="^(active|paused)$")
    discount_price: float | None = Field(default=None, gt=0)
    items: list[ComboItemCreate] | None = None


class ComboDetailItem(BaseModel):
    id: str
    spec_id: str
    quantity: int
    dish_id: str
    dish_name: str
    dish_status: str
    spec_name: str
    spec_sale_price: float
    spec_cost: float
    subtotal_sale: float
    subtotal_cost: float


class Combo(ComboBase):
    id: str
    items: list[ComboDetailItem]
    original_total: float
    total_cost: float
    final_price: float
    gross_profit: float
    gross_margin: float
    has_risk: bool
    risk_items: list[str]
