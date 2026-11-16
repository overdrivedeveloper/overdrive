/** An intent whose target or approval spender is not an Overdrive contract. Nothing was signed or sent. */
export class OverdriveIntentMismatch extends Error {
  constructor(message: string, readonly field: string, readonly address: string) {
    super(message);
    this.name = "OverdriveIntentMismatch";
  }
}

/** Every non-2xx answer becomes one of these; `code` is the API's own error code (for example `RATE_LIMITED`, `CLOSED`). */
export class OverdriveApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** Why a quote or buy is blocked, when the API says so. */
    readonly reason?: string,
    message?: string,
    /** Seconds to wait, from `Retry-After`, on a 429 or 503. */
    readonly retryAfterSeconds?: number,
  ) {
    super(message ?? code);
    this.name = "OverdriveApiError";
  }
}

/** The request was malformed (BAD_REQUEST). Fix the input; do not retry. */
export class OverdriveBadRequestError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveBadRequestError"; } }
/** The gear, account or vault does not exist (NOT_FOUND). */
export class OverdriveNotFoundError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveNotFoundError"; } }
/** Too many requests (RATE_LIMITED). `retryAfterSeconds` says how long to wait. */
export class OverdriveRateLimitedError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveRateLimitedError"; } }
/** A price or volatility feed is too old to quote on (STALE). */
export class OverdriveStaleError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveStaleError"; } }
/** The market or the system is paused (PAUSED). */
export class OverdrivePausedError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdrivePausedError"; } }
/** The underlying market is closed (CLOSED). */
export class OverdriveClosedError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveClosedError"; } }
/** The gear's cap is reached (CAP_REACHED). */
export class OverdriveCapReachedError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveCapReachedError"; } }
/** The amount is under the minimum (BELOW_MIN). */
export class OverdriveBelowMinError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveBelowMinError"; } }
/** New buys wait because the exit reserve is under its floor (RESERVE_FLOOR). */
export class OverdriveReserveFloorError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveReserveFloorError"; } }
/** The API or its upstream failed (UPSTREAM, 5xx). Safe to retry later. */
export class OverdriveUpstreamError extends OverdriveApiError { constructor(...a: ConstructorParameters<typeof OverdriveApiError>) { super(...a); this.name = "OverdriveUpstreamError"; } }

const BY_CODE: Record<string, new (...a: ConstructorParameters<typeof OverdriveApiError>) => OverdriveApiError> = {
  BAD_REQUEST: OverdriveBadRequestError, NOT_FOUND: OverdriveNotFoundError, RATE_LIMITED: OverdriveRateLimitedError, STALE: OverdriveStaleError,
  PAUSED: OverdrivePausedError, CLOSED: OverdriveClosedError, CAP_REACHED: OverdriveCapReachedError, BELOW_MIN: OverdriveBelowMinError,
  RESERVE_FLOOR: OverdriveReserveFloorError, UPSTREAM: OverdriveUpstreamError,
};

/** The class for an API error code. Unknown codes (and network errors) get the base `OverdriveApiError`. */
export function apiErrorFor(status: number, code: string, reason?: string, message?: string, retryAfterSeconds?: number): OverdriveApiError {
  const Cls = BY_CODE[code] ?? OverdriveApiError;
  return new Cls(status, code, reason, message, retryAfterSeconds);
}
