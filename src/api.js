// All requests from React to the Express API go through this file.
// VITE_API_URL can override the address; otherwise use the local server.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

// Sends a request and returns the JSON response.
// Throws an Error with a readable message if anything goes wrong.
async function request(path, options = {}) {
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    // fetch only throws when the server can't be reached at all
    throw new Error("Can't reach the server. Make sure the API is running (cd server, then npm run dev).")
  }

  if (res.status === 204) return null // success with no body (DELETE)

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // use the { error: "..." } message our Express API sends back
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}

export const getSessions = () => request('/sessions')
export const getTutors = () => request('/tutors')

export const createSession = (session) =>
  request('/sessions', { method: 'POST', body: JSON.stringify(session) })

export const updateSession = (id, session) =>
  request(`/sessions/${id}`, { method: 'PUT', body: JSON.stringify(session) })

export const deleteSession = (id) =>
  request(`/sessions/${id}`, { method: 'DELETE' })