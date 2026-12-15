export function refreshSessionKey(jti) {
  return `RefreshSession:${jti}`;
}
