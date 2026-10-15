"""EVOLVE v1.4: source-aware ingestion and vector search. Advisory-only.

Requires a configured PostgreSQL+pgvector database and embedding API credentials.
The caller must authenticate and derive tenant_id from a trusted identity.
"""
import os
from dataclasses import dataclass
import psycopg
from pgvector.psycopg import register_vector
from openai import OpenAI
from .retrieval import search_chunks

EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIM = 1536
MAX_CHARS = 1600
OVERLAP = 200

@dataclass(frozen=True)
class SourceDocument:
    source_id: str
    title: str
    content: str
    provider: str | None = None
    source_url: str | None = None
    published_at: str | None = None
    access_level: str = "authorized_internal"

def chunk_text(text: str, size: int = MAX_CHARS, overlap: int = OVERLAP) -> list[str]:
    if not 0 <= overlap < size: raise ValueError("Invalid chunk parameters")
    text = " ".join(text.split())
    if not text: return []
    chunks=[]
    step=size-overlap
    for i in range(0,len(text),step):
        chunks.append(text[i:i+size])
        if i+size>=len(text): break
    return chunks

def validate_document(doc: SourceDocument) -> None:
    if not doc.source_id.strip() or not doc.title.strip() or not doc.content.strip():
        raise ValueError("Source ID, title and content are required")
    if doc.provider not in (None,"Deloitte","Accenture"):
        raise ValueError("Unsupported provider")
    if doc.access_level not in ("public","authorized_internal"):
        raise ValueError("Invalid access level")
    if doc.provider and (not doc.source_url or not doc.published_at):
        raise ValueError("Benchmark sources require URL and publication date")
    if len(doc.content)>1_000_000: raise ValueError("Document too large")

def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts: return []
    client=OpenAI()
    result=client.embeddings.create(model=EMBEDDING_MODEL,input=texts)
    vectors=[item.embedding for item in sorted(result.data,key=lambda x:x.index)]
    if any(len(v)!=EMBEDDING_DIM for v in vectors):
        raise ValueError("Unexpected embedding dimension")
    return vectors

def ingest_document(*, tenant_id: str, doc: SourceDocument) -> int:
    if not tenant_id: raise ValueError("Trusted tenant ID is required")
    validate_document(doc)
    chunks=chunk_text(doc.content)
    vectors=embed_texts(chunks)
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            # Idempotent replacement, scoped to tenant and source.
            cur.execute("DELETE FROM knowledge_chunks WHERE tenant_id=%s AND source_id=%s",(tenant_id,doc.source_id))
            for content,vector in zip(chunks,vectors):
                cur.execute(
                    """INSERT INTO knowledge_chunks
                    (tenant_id,source_id,title,content,provider,source_url,published_at,access_level,embedding)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                    (tenant_id,doc.source_id,doc.title,content,doc.provider,doc.source_url,doc.published_at,doc.access_level,vector))
    return len(chunks)

def retrieve_evidence(*, tenant_id: str, query: str, provider: str | None = None, limit: int = 5) -> list[dict]:
    if not query.strip(): raise ValueError("Query required")
    if provider not in (None,"Deloitte","Accenture"): raise ValueError("Unsupported provider")
    vector=embed_texts([query])[0]
    return [dict(source_id=x.source_id,title=x.title,excerpt=x.excerpt,provider=x.provider,distance=x.distance)
            for x in search_chunks(tenant_id=tenant_id,embedding=vector,provider=provider,limit=limit)]
