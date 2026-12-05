from uuid import UUID
from fastapi import APIRouter, HTTPException
from .schemas import PostCreate, PostRead

router = APIRouter(tags=["posts"])

@router.get("/posts", response_model=list[PostRead])
def list_posts():
    # TODO: Query public, active posts from PostgreSQL.
    return []

@router.post("/posts", status_code=201)
def create_post(post: PostCreate):
    # TODO: Authenticate officer, validate membership, persist, trigger alert.
    raise HTTPException(501, "Post creation not implemented")

@router.get("/posts/{post_id}")
def get_post(post_id: UUID):
    raise HTTPException(501, "Post retrieval not implemented")

@router.patch("/posts/{post_id}")
def edit_post(post_id: UUID):
    raise HTTPException(501, "Post editing not implemented")

@router.delete("/posts/{post_id}")
def delete_post(post_id: UUID):
    raise HTTPException(501, "Post deletion not implemented")

@router.get("/organizations/{organization_id}/posts")
def organization_posts(organization_id: UUID):
    raise HTTPException(501, "Organization dashboard not implemented")
