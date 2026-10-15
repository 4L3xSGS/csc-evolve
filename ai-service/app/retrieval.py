"""PostgreSQL/pgvector retrieval with tenant-level filtering.

The caller MUST derive tenant_id from authenticated identity, never from user input.
This is a low-level adapter, not an HTTP endpoint or ingestion pipeline.
"""
import os
from dataclasses import dataclass
import psycopg
from pgvector.psycopg import register_vector

@dataclass(frozen=True)
class RetrievedChunk:
    source_id: str
    title: str
    excerpt: str
    distance: float
    provider: str | None

def search_chunks(*, tenant_id: str, embedding: list[float], limit: int = 5, provider: str | None = None) -> list[RetrievedChunk]:
    if not tenant_id: raise ValueError("tenant_id is required")
    if not embedding: raise ValueError("embedding is required")
    if not 1 <= limit <= 30: raise ValueError("limit must be 1..30")
    dsn = os.environ["DATABASE_URL"]
    with psycopg.connect(dsn) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(
                """SELECT source_id, title, content, embedding <=> %s AS distance, provider
                   FROM knowledge_chunks
                   WHERE tenant_id = %s AND (%s IS NULL OR provider = %s)
                   ORDER BY embedding <=> %s LIMIT %s""",
                (embedding, tenant_id, provider, provider, embedding, limit),
            )
            return [RetrievedChunk(*row) for row in cur.fetchall()]
