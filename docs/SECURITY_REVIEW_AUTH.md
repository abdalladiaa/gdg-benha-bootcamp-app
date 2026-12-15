# Auth Security Review

Date: 2026-12-15
Scope: JWT access tokens, refresh-token rotation, authentication middleware, RBAC, logout, password-reset revocation, login hardening.
Result: 53/53 checks passing after fixes.

## Scope tested

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- Access-token verification in `src/middleware/auth.middleware.js`
- Role enforcement in `src/middleware/rbac.middleware.js`
- User model fields `tokenVersion`, `isDisabled`, `disabledAt`
- Password-reset invalidation via `tokenVersion`
- Refresh-session storage in Redis

## Method

- Static review of the auth module, token utilities, middleware, user model, and routes.
- Runtime tests against a real MongoDB instance and a Redis-protocol test server.
- HTTP tests against the real Express app on a local port.
- 43 service/model/middleware checks and 10 HTTP route checks.

## Findings fixed

| ID | Severity | Finding | Impact | Fix |
| --- | --- | --- | --- | --- |
| AUTH-01 | High | Auth middleware trusted the `role` claim in the JWT without comparing it to the current database role. | A demoted `head` or `core` user could keep privileged access until the access token expired. | Middleware now rejects tokens whose `role` does not match the user record. |
| AUTH-02 | High | Replaying a rotated refresh token was rejected, but the newly issued token family stayed valid. | An attacker who used a stolen refresh token first could keep access after the legitimate user replayed the old token. | A valid refresh JWT with no matching Redis session now increments `tokenVersion`, revoking the whole token family. |
| AUTH-03 | Medium | Logout deleted the Redis session before incrementing `tokenVersion`. | If Redis was unavailable, logout failed and old tokens stayed valid. | `tokenVersion` is incremented first; Redis deletion is best-effort because the version check already revokes refresh tokens. |
| AUTH-04 | Medium | A refresh token issued before a role change could still be rotated. | Stale authorization state survived a role change. | Refresh now rejects tokens whose role differs from the database role. |
| AUTH-05 | Medium | Login checked account state before verifying the password. | Attackers could enumerate registered, unverified, disabled, or deleted accounts without knowing the password. | Password verification now happens first; unknown emails use a dummy bcrypt hash to reduce timing differences. |

## Verified controls

- JWT algorithm `none` is rejected.
- Tokens signed with the wrong secret are rejected.
- Role-secret confusion is rejected.
- Expired, malformed, and empty tokens are rejected.
- Access tokens cannot be used at the refresh endpoint.
- Refresh tokens cannot authenticate protected routes.
- Missing, malformed, or non-Bearer authorization headers return `401`.
- Deleted and disabled users are blocked even with a valid JWT.
- Tokens with an outdated `tokenVersion` are rejected after logout or password reset.
- Refresh rotation removes the old session and issues a new access/refresh pair.
- Reused and replayed refresh tokens are rejected and revoke the token family.
- Refresh sessions are bound to the user ID and `tokenVersion`.
- Disabled and deleted users cannot refresh.
- Logout revokes the current access token and all refresh tokens.
- Logout succeeds and still revokes tokens during a Redis outage.
- RBAC blocks unauthenticated requests and unauthorized roles.
- Refresh body validation rejects missing, empty, and non-string tokens.
- Refresh endpoint rate limiting returns `429` after the configured threshold.

## Test inventory

| Area | Checks |
| --- | --- |
| JWT forgery and primitive tests | 9 |
| User model and repository behavior | 4 |
| Login security | 6 |
| Refresh rotation and replay | 10 |
| Authentication middleware | 8 |
| Logout and revocation | 2 |
| RBAC | 3 |
| Request validation | 1 |
| HTTP route behavior | 10 |
| Total | 53 |

## Residual risks and recommendations

1. Legacy tokens without a `tokenVersion` claim are treated as version `0` until they expire. On deployment, bump `tokenVersion` for all existing users or rotate JWT secrets to invalidate legacy tokens immediately.
2. Refresh-token reuse revokes all sessions through `tokenVersion`. This is secure but can log out other devices. If per-device revocation is required, add a refresh-token family ID and revoke only that family.
3. Refresh sessions depend on Redis. A Redis flush or restart invalidates refresh tokens and can force re-login. Monitor Redis availability and persistence.
4. Rate limiting uses `req.ip`. Behind a reverse proxy, configure Express `trust proxy` correctly, otherwise limits may be applied to the proxy IP or bypassed.
5. The app does not yet configure Helmet, CORS policy, or an explicit JSON body size limit. Add these before production deployment.
6. `requireRole` is implemented but not yet attached to protected module routes. Apply it to head/core endpoints as those modules are built.
7. For web clients, store tokens in secure, non-persistent storage where possible. If a browser client is added, prefer HttpOnly secure cookies for refresh tokens.
8. JWT payloads include email for convenience. Consider removing unnecessary PII and standardizing claims with `sub`, `iss`, and `aud` if this API will serve multiple clients.
9. Logout currently logs out all sessions because it increments `tokenVersion`. This matches the documented logout-all behavior; add a separate current-device logout if needed.

## Deployment checklist

- Set strong, unique values for all `JWT_*` secrets.
- Invalidate old tokens by bumping `tokenVersion` or rotating secrets.
- Set `trust proxy` correctly when deployed behind a load balancer or reverse proxy.
- Add Helmet, a restrictive CORS policy, and an explicit body size limit.
- Attach `requireRole` to all head/core routes.
- Keep Redis available and monitored; refresh rotation and OTP flows depend on it.
