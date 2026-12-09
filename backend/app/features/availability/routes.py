from uuid import UUID
from typing import Literal

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel

from app.database import get_connection
from app.features.accounts.dependencies import (
    Actor,
    require_actor,
    require_officer,
)
from .service import get_analytics

router = APIRouter(tags=["availability"])


class AvailabilityUpdate(BaseModel):
    availability: Literal["available", "low", "gone"]


@router.patch("/posts/{post_id}/availability")
def update_availability(
    post_id: UUID,
    body: AvailabilityUpdate,
    actor: Actor = Depends(require_actor),
    conn=Depends(get_connection),
):
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT organization_id
            FROM posts
            WHERE id = %s
            FOR UPDATE
            """,
            (post_id,),
        )

        post = cursor.fetchone()

        if post is None:
            raise HTTPException(404, "Post not found")

        require_officer(actor, post[0])

        cursor.execute(
            """
            UPDATE posts
            SET availability = %s,
                updated_at = now()
            WHERE id = %s
            """,
            (body.availability, post_id),
        )

    return {
        "post_id": post_id,
        "availability": body.availability,
    }


@router.post("/posts/{post_id}/reports")
def report_availability(
    post_id: UUID,
    body: AvailabilityUpdate,
    actor: Actor = Depends(require_actor),
    conn=Depends(get_connection),
):
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT id FROM posts
            WHERE id = %s
              AND visibility = 'public'
              AND starts_at <= now()
              AND expires_at > now()
              AND availability != 'gone'
            FOR UPDATE
            """,
            (post_id,),
        )

        if cursor.fetchone() is None:
            raise HTTPException(
                404, "Active food post not found"
            )

        cursor.execute(
            """
            INSERT INTO availability_reports
                (post_id, user_id, availability)
            VALUES (%s, %s, %s)
            ON CONFLICT (post_id, user_id)
            DO UPDATE SET
                availability = EXCLUDED.availability,
                created_at = now()
            """,
            (post_id, actor.user_id, body.availability),
        )

    return {
        "message": "Report submitted",
        "availability": body.availability,
    }


@router.get("/organizations/{organization_id}/analytics")
def analytics(
    organization_id: UUID,
    actor: Actor = Depends(require_actor),
    conn=Depends(get_connection),
):
    require_officer(actor, organization_id)

    return get_analytics(conn, organization_id)

@router.get("/posts/{post_id}/reports")
def get_report_summary(
    post_id: UUID,
    actor: Actor = Depends(require_actor),
    conn=Depends(get_connection),
):
    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT organization_id FROM posts WHERE id = %s",
            (post_id,),
        )

        post = cursor.fetchone()

        if post is None:
            raise HTTPException(404, "Post not found")

        require_officer(actor, post[0])

        cursor.execute(
            """
            SELECT
                COUNT(*) FILTER (WHERE availability = 'available'),
                COUNT(*) FILTER (WHERE availability = 'low'),
                COUNT(*) FILTER (WHERE availability = 'gone'),
                COUNT(*)
            FROM availability_reports
            WHERE post_id = %s
            """,
            (post_id,),
        )

        available, low, gone, total = cursor.fetchone()

    return {
        "available": available,
        "low": low,
        "gone": gone,
        "total": total,
    }