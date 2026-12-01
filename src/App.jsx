import { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router'
import Navbar from './components/Navbar'
import FindTutoring from './components/FindTutoring'
import SessionDetails from './components/SessionDetails'
import ManageSessions from './components/ManageSessions'
import NotFound from './components/NotFound'
import * as api from './api'
import './App.css'

export default function App() {
  const [sessions, setSessions] = useState([])
  const [tutors, setTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0) // bump this to load again

  // Load sessions AND tutors from the API when the app starts (and when Retry is clicked)
  useEffect(() => {
    let ignore = false // stops an old request from updating state after cleanup

    Promise.all([api.getSessions(), api.getTutors()])
      .then(([sessionData, tutorData]) => {
        if (ignore) return
        setSessions(sessionData)
        setTutors(tutorData)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [reloadKey])

  const retry = () => {
    setLoading(true)
    setError('')
    setReloadKey((k) => k + 1)
  }

  // Save to the API first, then update the screen with what the database returned.
  // If the API call fails, it throws, state is NOT changed, and ManageSessions shows the error.
  const addSession = async (data) => {
    const created = await api.createSession(data)
    setSessions((prev) => [...prev, created])
  }

  const updateSession = async (data) => {
    const updated = await api.updateSession(data.id, data)
    setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  const deleteSession = async (id) => {
    await api.deleteSession(id)
    setSessions((prev) => prev.filter((s) => s.id !== id))
  }

  let content
  if (loading) {
    content = (
      <main className="page">
        <p className="status">Loading tutoring sessions...</p>
      </main>
    )
  } else if (error) {
    content = (
      <main className="page">
        <div className="alert alert-error">
          <span>{error}</span>
          <button className="btn btn-small" onClick={retry}>Retry</button>
        </div>
      </main>
    )
  } else {
    content = (
      <Routes>
        <Route path="/" element={<FindTutoring sessions={sessions} />} />
        <Route
          path="/sessions/:id"
          element={<SessionDetails sessions={sessions} tutors={tutors} />}
        />
        <Route
          path="/manage"
          element={
            <ManageSessions
              sessions={sessions}
              tutors={tutors}
              onAdd={addSession}
              onUpdate={updateSession}
              onDelete={deleteSession}
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    )
  }

  return (
    <>
      <Navbar />
      {content}
    </>
  )
}
