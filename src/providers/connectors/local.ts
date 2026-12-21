// These are fixed, same-origin routes. API keys stay in the local server.
export function localRequest(route: '/api/state' | '/api/job' | '/api/tutor' | '/api/action', init?: RequestInit) {
  return fetch(route, init)
}
