def get_analytics(conn, organization_id):
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT
                COUNT(*),
                COALESCE(SUM(estimated_servings), 0),
                COUNT(*) FILTER (WHERE availability = 'gone')
            FROM posts
            WHERE organization_id = %s
            """,
            (organization_id,)
        )

        result = cursor.fetchone()

    return {
        "total_posts": result[0],
        "estimated_servings_offered": result[1],
        "posts_marked_gone": result[2]
    }