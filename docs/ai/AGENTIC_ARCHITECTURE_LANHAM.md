# EVOLVE AI — Architecture informed by AI Agents in Action

Reference: Micheal Lanham, *AI Agents in Action*, Manning, 2025, chapters 1, 4–11.

The book distinguishes assistants from autonomous agents and describes five building blocks: profile/persona, tools/actions, memory/knowledge, reasoning/evaluation, and planning/feedback. Its examples include multi-agent orchestration, RAG, evaluation and planning.

EVOLVE adaptation: retain AI agents in **Execute** and **Optimize**. Assess and Monitor are context/evidence providers, not separate agents in this release. The EVOLVE methodology and BPM CBOK remain the domain foundation.

Implemented increment:
- Explicit profiles with per-agent allowlisted tool identifiers.
- Reviewable bounded plans with unique step IDs and approval-required steps.
- Structural evaluation that rejects unknown evidence references but does not claim to verify factual grounding.

Not implemented: retrieval or memory storage, tool executor, multi-agent messaging, model-based critic, feedback loop, authenticated production workflow, or audit trail. No model is authorized to execute actions.

Next: implement tests and CI validation, secure evidence retrieval, grounded evaluation, controlled feedback and transactional audit.
