# Feature Specification: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Feature Branch**: `008-kiosk-shopper-flow` (spec tracked in directory `009-session-token-exchange`; no new branch created per explicit request — work continues on the existing `008-kiosk-shopper-flow` branch)

**Created**: 2026-07-15

**Status**: Draft

**Input**: User description: "Token-expiry mid-flow bug — session token exchange. Kiosk QR tokens are minted with a short, intentionally-rotating expiry (~20s) for anti-replay, but the same token is reused as the shopper's session credential across the whole flow (language selection, process pages). Any pause before/after picking a language causes the session to look expired, sending a legitimate shopper to the error page. Fix: exchange the token for a longer-lived one, once, at the shopper's entry point, applying to all processes (kiosk-verification and form-scan), using an extend-only policy so already long-lived tokens (form-scan) are never shortened. The exchange must fail open (continue with the original token if the exchange call errors or times out) and must produce distinct logging for expired vs. invalid/tampered tokens."

## Clarifications

### Session 2026-07-15

- Q: What should the extended session validity duration be (FR-009)? → A: 7200 seconds (2 hours), configured via an environment variable (not hard-coded).
- Q: What is the timeout threshold for the exchange call before it is considered "not responding promptly" and the flow fails open (FR-005)? → A: 500ms, matching the existing proof-of-presence fail-open timeout convention.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Shopper pauses on language selection without losing their session (Priority: P1)

A shopper scans the rotating kiosk QR code and lands on the language selection screen. They take some time (longer than the QR code's own short rotation window) to read the screen, decide on a language, or get briefly interrupted, before tapping their language and continuing into the verification flow.

**Why this priority**: This is the confirmed, currently-occurring bug. Shoppers are being incorrectly bounced to "This link is no longer valid" for entirely normal pacing, which blocks the core flow and directly damages the shopper experience and trust in the kiosk.

**Independent Test**: Can be tested by generating a kiosk QR session, waiting past the QR's short rotation window before selecting a language (and again after selecting a language, before completing verification), and confirming the shopper reaches and completes the verification flow instead of being redirected to the error page.

**Acceptance Scenarios**:

1. **Given** a shopper has scanned a kiosk QR code and landed on language selection, **When** they wait past the QR code's short rotation window before selecting a language, **Then** they can still select a language and proceed without being redirected to the error page.
2. **Given** a shopper has selected a language and is on a process screen, **When** they pause for a period longer than the QR code's original short rotation window but within the new session validity window, **Then** subsequent navigation within the flow continues to work normally.
3. **Given** a shopper's session has genuinely exceeded the new, extended session validity window (or the link is otherwise no longer valid), **When** they attempt to navigate, **Then** they are still redirected to the error page as before.

---

### User Story 2 - Session extension applies consistently across all entry processes (Priority: P2)

A shopper enters the shopper flow via a form-scan link (which already carries a long, business-set expiry) rather than a kiosk QR code. Their session experience must remain unchanged: no shortening of their existing validity, and no unintended new behavior introduced by the fix.

**Why this priority**: The fix must be generalized to any process type so that future entry points needing short-lived credentials are automatically protected, without regressing the flow that already works correctly today (form-scan).

**Independent Test**: Can be tested by generating a form-scan link with a far-future expiry, completing the exchange step, and confirming the resulting session expiry is unchanged (not shortened) and the flow behaves identically to today.

**Acceptance Scenarios**:

1. **Given** a shopper enters via a form-scan link with a far-future expiry, **When** the session extension step runs, **Then** the resulting session expiry is at least as long as the original (never shortened).
2. **Given** a shopper enters via any supported process type, **When** they navigate through the flow, **Then** the extension behavior is applied consistently regardless of which process type they used to enter.

---

### User Story 3 - Support can distinguish expired vs. invalid sessions from logs (Priority: P3)

When a shopper's link ultimately fails validation, whoever operates/supports the kiosk fleet needs to be able to tell, after the fact, whether the failure was because the session had genuinely run out of time versus the link/token being invalid or tampered with, in both the extension step and the final validation step.

**Why this priority**: This is a supportability/diagnostic improvement rather than a shopper-facing behavior change, so it is valuable but lower priority than fixing the actual shopper-facing bug.

**Independent Test**: Can be tested by triggering an expired-token case and a tampered/invalid-token case separately, and confirming the two cases produce distinguishable log entries at both the session-extension step and the final validation step.

**Acceptance Scenarios**:

1. **Given** a token has genuinely expired, **When** it is presented for extension or final validation, **Then** a log entry distinctly identifies the outcome as "expired" (as opposed to "invalid").
2. **Given** a token is malformed or has been tampered with, **When** it is presented for extension or final validation, **Then** a log entry distinctly identifies the outcome as "invalid" (as opposed to "expired").

---

### Edge Cases

- What happens when the session-extension step itself is unavailable, errors, or is too slow to respond? The shopper's journey MUST NOT be blocked or delayed on this account — the flow continues using the original token, with a distinct log entry recording that the extension was skipped and why.
- What happens if the session-extension step fails open (per above) and the original token has *already* expired by the time the shopper navigates? The shopper still reaches the existing error page — this is an accepted residual risk when the extension step is unavailable, not a regression from today's behavior.
- What happens when a shopper refreshes the page or re-uses a link after their session was already extended? Navigation should use the already-extended session value so the shopper is not penalized by the original short window a second time.
- What happens with a token that is both expired and tampered with (e.g. an attacker modifies an expired token)? It MUST still be rejected as invalid — the fix must never grant validity to a tampered token, regardless of its claimed expiry.
- What happens for a process type not yet anticipated by this fix? The extension mechanism must not be hard-coded to a single process type, so it can apply to new entry points without additional bug fixes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a way to exchange a shopper's session credential, once at the point the shopper's flow begins, for one with an extended validity window, without altering any of the credential's other data (e.g. which process/reference it applies to).
- **FR-002**: The exchange MUST never shorten a credential's validity — the resulting validity MUST always be at least as long as the original.
- **FR-003**: The exchange MUST apply uniformly to all current shopper entry process types (kiosk-verification and form-scan), not be limited to one.
- **FR-004**: Once a credential has been exchanged, the extended credential MUST be used for the remainder of that shopper's navigation through the flow (the shopper must not need to re-authenticate or be re-penalized by the original short window).
- **FR-005**: If the exchange step cannot be completed (the exchange fails, errors, or does not respond within 500ms), the system MUST proceed using the shopper's original credential rather than blocking, delaying noticeably, or failing the shopper's journey.
- **FR-006**: System MUST distinguish, in logs, between a credential that failed because it had **expired** versus one that failed because it was **invalid/tampered with**, both when the exchange step rejects a credential and when final session validation rejects one before sending the shopper to the error page.
- **FR-007**: The exchange capability MUST only be invokable by trusted, first-party parts of the system (e.g. the shopper flow's own server-side entry point), not exposed for direct, unauthenticated public use.
- **FR-008**: The exchange capability MUST be protected against excessive/abusive call volume.
- **FR-009**: The extended session validity duration MUST be configurable via an environment variable rather than fixed in code, so it can be tuned without a code change. Default value: 7200 seconds (2 hours).
- **FR-010**: The exchange MUST occur only once per shopper session at the flow's single entry point, not be re-triggered on every subsequent navigation.
- **FR-011**: A truly expired session (beyond the new, extended validity) or a tampered/invalid credential MUST still be rejected and the shopper still redirected to the existing error experience — the fix must not weaken existing protection against invalid or tampered credentials.

### Key Entities *(include if feature involves data)*

- **Shopper Session Credential**: The token a shopper carries through the flow (originating from a kiosk QR scan or a form-scan link) that identifies which process and reference the shopper is engaged in and how long that session remains valid.
- **Session Extension Outcome**: The result of attempting to extend a shopper session credential's validity — either a successful extension (new validity window, all other data preserved) or a failure, with a distinguishable reason (expired vs. invalid/tampered vs. extension-unavailable).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Shoppers who pause for any length of time up to the new session validity window (before or after selecting a language) no longer see "This link is no longer valid" due to premature expiry — the previously-reproducible failure mode is eliminated.
- **SC-002**: Shoppers entering via form-scan links experience no change in their existing session duration or flow behavior after this fix is introduced.
- **SC-003**: When the session-extension step is unavailable or slow, shopper-perceived flow timing is not noticeably affected — the exchange call is bounded by a 500ms timeout, after which the flow proceeds using the original token, adding no perceptible delay to reaching the language selection screen.
- **SC-004**: 100% of sessions that end in the error page produce a log entry that lets support staff determine, without additional investigation, whether the cause was expiry or an invalid/tampered credential.
- **SC-005**: No previously-rejected tampered or genuinely-expired-beyond-window credential becomes accepted as a result of this change (no security regression from the extension mechanism).

## Assumptions

- The kiosk QR's own short rotation window (used for anti-replay of the rotating code itself) is unaffected by this fix and remains intentionally short.
- The default extended session validity is 7200 seconds (2 hours), configured via an environment variable (see FR-009).
- Only trusted, server-side, first-party code paths will invoke the session-extension capability; it is not intended to be called directly by end-user browsers.
- The shopper-facing error page's wording will not change as part of this fix — the expired-vs-invalid distinction is for internal logging/diagnostics only, not shopper-visible messaging.
- The existing mechanism used to issue and validate shopper session credentials continues to be used as-is; this fix changes when/how long a credential is valid for, not how it is issued or verified structurally.
- Form-scan credentials' business-set far-future expiries are treated as already "long enough" and are the reference case the extend-only policy is designed to protect.
