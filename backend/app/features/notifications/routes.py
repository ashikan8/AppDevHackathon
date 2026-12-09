from fastapi import APIRouter, Depends

from ...database import get_connection
from ..accounts.dependencies import Actor, require_actor
from . import repository
from .schemas import Preferences, PreferencesUpdate

router = APIRouter(tags=["notifications"])


# The actor comes only from Person 2's verified-credentials dependency, which fails
# closed (501) until authentication is implemented. Client-sent user ids are never used.
@router.get("/preferences", response_model=Preferences)
def preferences(actor: Actor = Depends(require_actor), conn=Depends(get_connection)):
    return repository.get_preferences(conn, actor.user_id)


@router.patch("/preferences", response_model=Preferences)
def update_preferences(
    update: PreferencesUpdate,
    actor: Actor = Depends(require_actor),
    conn=Depends(get_connection),
):
    current = repository.get_preferences(conn, actor.user_id)
    return repository.save_preferences(conn, actor.user_id, update.apply_to(current))
