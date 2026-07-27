# Debugging a Flaky Multi-Step Agent Pipeline

## 1. Reproduce & Classify First
Before touching code, separate the three failure modes — they have different root causes:
- **Timeouts** → usually upstream latency, retry storms, or unbounded loops
- **Malformed output** → usually parsing/schema drift between steps
- **Silent wrong-data success** → the most dangerous; usually bad context passed between steps, stale cache, or a tool returning defaults on failure

> Rule: never debug all three at once. Triage which one is happening *this run* before investigating.

## 2. Check Observability Basics First
- [ ] Are all steps logged with **step name, input hash, output hash, latency, token count**?
- [ ] Is there a **run ID / trace ID** propagated across every step and tool call?
- [ ] Do logs capture **raw model output** before any parsing/post-processing?
- [ ] Are tool call inputs/outputs logged separately from the LLM's reasoning trace?

If any of these are missing, **stop debugging and add them first**. You can't fix what you can't see.

## 3. Pull These Logs/Artifacts
1. Full trace for a **failed run** (step-by-step, with timestamps)
2. Full trace for a **successful run** with the same/similar input (diff the two)
3. Raw LLM responses (pre-parsing) for the failing step
4. Tool/API response logs — status codes, latency, payload size
5. System/infra metrics: memory, concurrency, rate-limit headers
6. Any retry/backoff logs — retries often mask the real error

## 4. Isolate the Failure Point
Work backward from the bad output:

Final Output (bad)
↑ diff against expected
Step N input ← was this correct?
↑
Step N-1 output ← was THIS correct?
↑
... repeat until you find the first step where output ≠ expected

The first step where input was correct but output was wrong is your root cause.

## 5. For Each Failure Mode Specifically

**Timeouts**
- Check p50/p95/p99 latency per step, not just averages
- Look for unbounded retries or missing timeout configs on tool calls
- Check for concurrency limits / rate limiting silently queuing requests

**Malformed Output**
- Compare the raw model output against the expected schema
- Check if a prompt template recently changed (even whitespace/formatting)
- Check if the parser is strict-mode and failing on valid-but-different JSON shapes
- Look for truncated output (max_tokens hit mid-JSON)

**Silent Wrong Data**
- Check if a tool call is failing but returning a default/empty value instead of raising
- Check if context window truncation is silently dropping earlier steps' output
- Check if there's caching returning stale results
- Check if two steps assume different data formats (e.g., one expects ISO date, another expects Unix timestamp)

## 6. Isolate Variables
- Re-run the **exact same input** 5–10 times → is it deterministic or flaky?
  - Deterministic bug → logic error, easy to fix
  - Flaky bug → race condition, timeout threshold, or model non-determinism
- Bisect the pipeline: run steps 1→N individually with fixed/mocked inputs to find where non-determinism enters
- Pin model version, temperature, and prompt — rule out "the model just responded differently"

## 7. Common Root Causes Checklist
- [ ] Prompt/schema drift between steps (upstream changed, downstream didn't)
- [ ] No retry/backoff → transient network blips become hard failures
- [ ] No idempotency → retries duplicate side effects or corrupt state
- [ ] Context truncation silently dropping data
- [ ] Tool failures swallowed (try/except returning `{}` instead of raising)
- [ ] Race condition in parallel steps writing to shared state
- [ ] Version mismatch between agent and tool/schema definitions

## 8. Fix Verification
- Add a **regression test** using the exact failing input/trace
- Re-run 20–50x under load to confirm flakiness is gone, not just "didn't repro once"
- Add/confirm alerting on the specific failure signature so it's caught automatically next time