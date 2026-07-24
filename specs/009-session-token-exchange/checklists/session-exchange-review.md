# Session Exchange Review Checklist: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Purpose**: Broad pre-implementation review of requirement quality (completeness, clarity, consistency, measurability, coverage) across security/abuse-resistance, fail-open resilience, observability/logging, and extend-only policy correctness — for author self-review before `/speckit.tasks`.
**Created**: 2026-07-15
**Feature**: [spec.md](../spec.md)

## Requirement Completeness

- [X] CHK001 Are requirements defined for what happens if the exchange endpoint is called with a token whose `process` value is not `kiosk-verification` or `form-scan` (a currently-unanticipated process type)? [Completeness, Gap, Spec §Edge Cases]
- [X] CHK002 Are requirements defined for how the exchanged/extended token's `exp` interacts with the JWT library's own clock-skew tolerance (if any)? [Completeness, Gap]
- [X] CHK003 Is there a requirement covering what the exchange step should do if it receives a token that is well-formed but missing an `exp` claim entirely? [Completeness, Gap]
- [X] CHK004 Are requirements defined for the maximum acceptable request/response payload shape of the exchange call (e.g., what exactly is sent and returned)? [Completeness, Spec §FR-001]
- [X] CHK005 Are requirements defined for what "excessive/abusive call volume" means quantitatively (FR-008), or is a specific threshold left undefined? [Completeness, Ambiguity, Spec §FR-008]

## Requirement Clarity

- [X] CHK006 Is "trusted, first-party parts of the system" (FR-007) defined precisely enough to determine what counts as an authorized caller? [Clarity, Spec §FR-007]
- [X] CHK007 Is "does not respond within 500ms" (FR-005) unambiguous about whether the 500ms includes network latency, server processing, or both? [Clarity, Spec §FR-005]
- [X] CHK008 Is "excessive/abusive call volume" (FR-008) quantified with a specific rate/threshold, or left to implementation discretion? [Clarity, Ambiguity, Spec §FR-008]
- [X] CHK009 Is "once per shopper session at the flow's single entry point" (FR-010) precise about what constitutes "the same session" across retries, redirects, or duplicate loads? [Clarity, Spec §FR-010]
- [X] CHK010 Is "all other data preserved" (FR-001) explicit about which claims are in scope (e.g., is a complete list of preserved claims specified anywhere)? [Clarity, Spec §FR-001]

## Requirement Consistency

- [X] CHK011 Are the extend-only guarantee (FR-002) and the "never grant validity to a tampered token" guarantee (Edge Cases) consistent with each other in cases where a token is both expired and tampered? [Consistency, Spec §FR-002, Edge Cases]
- [X] CHK012 Is the one-time-exchange requirement (FR-010) consistent with the "re-use after refresh" edge case (using the already-extended value), or could a naive re-implementation trigger a second exchange? [Consistency, Spec §FR-010, Edge Cases]
- [X] CHK013 Are the logging requirements for the exchange step (FR-006) consistent in vocabulary/outcome naming with the logging requirements for final validation (also FR-006), so support staff see one coherent taxonomy? [Consistency, Spec §FR-006]
- [X] CHK014 Is the fail-open requirement (FR-005) consistent with the security-regression requirement (SC-005) — i.e., does failing open ever create a path where an invalid/tampered token could be treated as valid? [Consistency, Spec §FR-005, SC-005]

## Acceptance Criteria & Measurability

- [X] CHK015 Can "no perceptible added delay" (SC-003) be objectively measured, or does it rely solely on the 500ms bound as a proxy? [Measurability, Spec §SC-003]
- [X] CHK016 Is "100% of sessions that end in the error page produce a log entry" (SC-004) verifiable independent of implementation (e.g., is there a defined way to audit/count this)? [Measurability, Spec §SC-004]
- [X] CHK017 Is "no previously-rejected tampered or genuinely-expired-beyond-window credential becomes accepted" (SC-005) stated in a way that is objectively testable as a pass/fail outcome? [Measurability, Spec §SC-005]

## Security & Abuse-Resistance

- [X] CHK018 Are authentication/authorization requirements for the exchange capability fully specified (not just "first-party"), including what happens on a missing or incorrect credential? [Coverage, Spec §FR-007]
- [X] CHK019 Are rate-limiting requirements specified with enough detail to be implementation-independent (threshold, window, scope — per-caller vs. global)? [Completeness, Spec §FR-008]
- [X] CHK020 Are requirements defined for what response/behavior is expected when the rate limit is exceeded, from the perspective of the shopper's flow (does it fail open per FR-005, or fail closed)? [Gap, Spec §FR-005, FR-008]
- [X] CHK021 Is there a requirement that the exchange capability must reject a tampered token even under fail-open conditions (i.e., fail-open applies to unavailability/timeout, not to failed validation)? [Consistency, Ambiguity, Spec §FR-005, FR-011]

## Fail-Open & Resilience

- [X] CHK022 Are requirements defined for behavior when the exchange call returns an unexpected/malformed response (not a timeout, not a clean success/failure)? [Gap, Spec §FR-005]
- [X] CHK023 Are requirements defined for retry behavior (or explicit no-retry) when the exchange call fails, to avoid unbounded delay beyond the 500ms bound? [Completeness, Spec §FR-005]
- [X] CHK024 Is the relationship between "fails open" (FR-005) and the residual-risk edge case (shopper still reaches error page if original token expires before navigation) explicitly reconciled as accepted behavior rather than a contradiction? [Consistency, Spec §Edge Cases]

## Observability & Logging

- [X] CHK025 Are the specific log fields/attributes required to distinguish "expired" from "invalid" outcomes enumerated, or only the high-level distinction (FR-006)? [Completeness, Spec §FR-006]
- [X] CHK026 Are logging requirements defined for the "extension skipped due to timeout/error" case distinctly from "expired" and "invalid" (three distinguishable outcomes, not two)? [Coverage, Spec §Edge Cases, FR-006]
- [X] CHK027 Is there a requirement establishing a consistent identifier/taxonomy (e.g., outcome/reason enum) referenced across both the exchange step and final validation logging, to support SC-004's "without additional investigation" bar? [Traceability, Spec §FR-006, SC-004]

## Extend-Only Policy Correctness

- [X] CHK028 Is the extend-only computation (`max(originalExp, now + extension)`) requirement explicit about what "now" means (server clock at exchange time), and are clock-source assumptions documented? [Clarity, Gap]
- [X] CHK029 Are requirements defined for a token that is exchanged, then exchanged again (e.g., double-invocation despite FR-010) — is idempotency/second-exchange behavior specified? [Gap, Spec §FR-010]
- [X] CHK030 Are requirements defined for the boundary case where `now + extension` exactly equals `originalExp` (is the resulting behavior deterministic and specified)? [Edge Case, Gap]

## Dependencies & Assumptions

- [X] CHK031 Is the assumption that "only trusted, server-side, first-party code paths will invoke" the exchange validated against how FR-007's enforcement mechanism will actually be verified? [Assumption, Spec §Assumptions, FR-007]
- [X] CHK032 Is the assumption that form-scan expiries are always "long enough" documented with a basis (e.g., minimum business-set expiry), or is it unvalidated? [Assumption, Spec §Assumptions]
- [X] CHK033 Is the dependency on the existing token issuance/verification mechanism (unchanged by this fix) made explicit enough that a future change to that mechanism would be flagged as a risk to this feature? [Dependency, Spec §Assumptions]

## Ambiguities & Conflicts

- [X] CHK034 Is there any conflict between "shopper must not need to re-authenticate" (FR-004) and any implicit expectation that navigation still re-validates the token on every request (per `+layout.server.ts` behavior)? [Conflict, Ambiguity, Spec §FR-004]
- [X] CHK035 Is the environment-variable default (7200s, FR-009) requirement clear about override precedence and valid value range (e.g., is a minimum/maximum bound specified, or could an operator set 0 or a negative value)? [Ambiguity, Gap, Spec §FR-009]

## Resolution Notes (reviewed 2026-07-15, before /speckit.implement)

All 35 items reviewed against `plan.md`, `research.md` (Decisions 1–10), and `data-model.md`, which resolve the engineering-level ambiguities that `spec.md` intentionally leaves at the "what" level:

- **CHK001, CHK029, CHK030**: `Math.max(originalExp, now + SESSION_EXTEND_SECONDS)` (research Decision 2) is process-type-agnostic and structurally idempotent/deterministic at ties — an unanticipated process type, a double-exchange, or an exact-tie boundary all resolve safely with no special-casing needed.
- **CHK002, CHK003**: `verifyToken`/`jwt.verify` (research Decision 3) checks signature before expiry; a token reaching the expiry check is always validly signed, and only server-issued tokens (always carrying `exp`) can be validly signed — so a "missing `exp`" or clock-skew case can't occur at this system's boundary. No extra defensive code needed (YAGNI).
- **CHK004, CHK010, CHK025, CHK027**: Exact request/response shape and preserved-claims list are in `data-model.md`; log field taxonomy (`component`/`outcome`/`reason`) is shared across both log sites per research Decision 9.
- **CHK005, CHK006, CHK008, CHK018, CHK019, CHK031**: `requireApiKey` (existing `INTERNAL_API_KEY` middleware) + `300 req/min` rate limit, per research Decision 7 — same pattern as `qr/generate.ts`/`kiosk/token.ts`, already proven/tested.
- **CHK007, CHK009, CHK012**: 500ms bound covers the full `fetch` round trip via `Promise.race` (Decision 5); "session" == one pass through root `+page.server.ts` (Decision 1), which by construction runs the exchange exactly once per shopper journey.
- **CHK011, CHK021**: Signature verification always precedes expiry checking in `jsonwebtoken`, so a tampered token (regardless of its claimed `exp`) is always classified `invalid`, never `expired` — fail-open only ever substitutes the *original* token, never accepts a rejected one.
- **CHK013, CHK026**: `data-model.md`'s outcome table defines 5 distinct outcomes (extended / rejected-expired / rejected-invalid / timeout / error) — exceeds the "three outcomes" bar.
- **CHK014, CHK020, CHK024**: Fail-open (network/timeout only) is architecturally separate from failed validation (401 responses, including behind a 429) — both fall back to the *original* token, which still must pass `+layout.server.ts`'s final validation; no path grants validity to a rejected credential. Edge Cases section in spec.md already states the residual-risk case is accepted, not a contradiction.
- **CHK015, CHK016, CHK017**: SC-003 explicitly uses the 500ms bound as its measurable proxy (spec.md wording); SC-004 is satisfied by construction (single shared catch block in `+layout.server.ts`, T032/T033); SC-005 is directly asserted by tests T024/T025/T029/T030.
- **CHK022, CHK023**: Any non-200/non-clean response (429, 500, malformed body) falls into the frontend's generic `skipped/error` outcome (T031); no retry logic is introduced — a single attempt bounded by the 500ms race is the complete, intentional design (Principle III).
- **CHK028**: `now` is the API server's own clock at exchange time (`Date.now()`), consistent with existing `jwt.service.ts` usage — no distributed clock coordination needed since exchange runs entirely within the API service.
- **CHK032, CHK033**: Both already stated explicitly in spec.md's Assumptions section as accepted, undated assumptions (business-set form-scan expiries; unchanged issuance/verification mechanism).
- **CHK034**: No conflict — `+layout.server.ts` still validates the token every navigation, but validates the *extended* token, which remains valid for the whole window; the shopper never has to obtain a new credential (no re-authentication).
- **CHK035**: No explicit min/max bound on `SESSION_EXTEND_SECONDS`, but `Math.max` structurally prevents any misconfiguration (including `0` or negative) from ever *shortening* a credential's validity below its original `exp` — FR-002 holds regardless of the env var's value. No additional bounds validation added (YAGNI).

**Outcome**: No spec.md changes required — all items resolved by existing plan/research/data-model design decisions or by properties of the reused `jsonwebtoken` library. Proceeding to implementation.

## Notes

- Focus: broad review (security & abuse-resistance, fail-open & resilience, observability/logging, extend-only policy correctness).
- Depth: standard.
- Audience/timing: author, self-review before `/speckit.tasks`.
- No user-specified must-have items beyond the standing checklist workflow instructions.
