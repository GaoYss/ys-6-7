from fastapi import APIRouter, Response, status

from app.schemas.combo import Combo, ComboCreate, ComboUpdate
from app.services import combo_service

router = APIRouter(tags=["combos"])


@router.get("/combos", response_model=list[Combo])
def get_combos() -> list[dict]:
    return combo_service.list_combos()


@router.get("/combos/{combo_id}", response_model=Combo)
def get_combo(combo_id: str) -> dict:
    return combo_service.get_combo(combo_id)


@router.post("/combos", response_model=Combo, status_code=status.HTTP_201_CREATED)
def post_combo(payload: ComboCreate) -> dict:
    return combo_service.create_combo(payload)


@router.put("/combos/{combo_id}", response_model=Combo)
def put_combo(combo_id: str, payload: ComboUpdate) -> dict:
    return combo_service.update_combo(combo_id, payload)


@router.delete("/combos/{combo_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_combo(combo_id: str) -> Response:
    combo_service.delete_combo(combo_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
