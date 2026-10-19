# EVOLVE AI v1.9 — Knowledge Context

This increment adds a permission-gated context assembler for Execute and Optimize agents.

- Identity and tenant must be verified by the backend before use.
- Evidence is retrieved by explicit reference, not through unrestricted semantic search.
- Returned excerpts are bounded and accompanied by source identifiers.
- Missing references are explicitly reported instead of fabricated.

**Not yet implemented:** persistent evidence repository, embedding/vector index, RAG search, document ingestion, citation verification, content sanitization, privacy policy and prompt-injection defenses for retrieved text. Do not treat excerpts as authoritative instructions.

The EVOLVE methodology and BPM CBOK remain domain references. Assess and Monitor supply data and evidence; no separate agents are created for them.
