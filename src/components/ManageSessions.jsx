import { useEffect, useRef, useState } from 'react'
import SessionForm from './SessionForm'
import { formatWhen, tutorLabel } from '../utils'

export default function ManageSessions({ sessions, tutors, onAdd, onUpdate, onDelete }) {
  // null = form closed, 'new' = adding, number = id being edited
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)          // true while a save request is running
  const [saveError, setSaveError] = useState('')       // shown inside the form
  const [deletingId, setDeletingId] = useState(null)   // row currently being deleted
  const [message, setMessage] = useState(null)         // { type: 'success' | 'error', text }
  const formRef = useRef(null)
  const topRef = useRef(null)

  useEffect(() => {
    if (editing !== null) formRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [editing])

  const locations = [...new Set(sessions.map((s) => s.location).filter(Boolean))].sort()
  const editingSession = typeof editing === 'number' ? sessions.find((s) => s.id === editing) : null

  const openForm = (value) => {
    setSaveError('')
    setMessage(null)
    setEditing(value)
  }

  const showMessage = (type, text) => {
    setMessage({ type, text })
    topRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSave = async (data) => {
    setSaving(true)
    setSaveError('')
    try {
      if (editing === 'new') {
        await onAdd(data)
        showMessage('success', `Added ${data.courses.join(', ')}. It's saved to the database.`)
      } else {
        await onUpdate(data)
        showMessage('success', `Saved changes to ${data.courses.join(', ')}.`)
      }
      setEditing(null) // close the form only if the save worked
    } catch (err) {
      setSaveError(`Couldn't save: ${err.message}`) // keep the form open so they can fix it
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete session "${s.courses.join(', ')}" (${formatWhen(s)})?`)) return

    setDeletingId(s.id)
    try {
      await onDelete(s.id)
      if (editing === s.id) setEditing(null)
      showMessage('success', `Deleted ${s.courses.join(', ')}.`)
    } catch (err) {
      showMessage('error', `Couldn't delete: ${err.message}`)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="page" ref={topRef}>
      <div className="section-head">
        <h2>Manage sessions</h2>
        <button className="btn" onClick={() => openForm('new')}>+ Add session</button>
      </div>
      <p className="muted">{sessions.length} sessions. Changes are saved to the database.</p>

      {message && (
        <div className={`alert alert-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>
          <span>{message.text}</span>
          <button className="btn btn-small btn-secondary" onClick={() => setMessage(null)}>Dismiss</button>
        </div>
      )}

      <div className="table-wrap">
        <table className="sessions-table">
          <thead>
            <tr>
              <th>Course</th><th>Day / Time</th><th>Room</th><th>Type</th><th>Tutor</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id}>
                <td>{s.courses.join(', ')}</td>
                <td>{formatWhen(s)}</td>
                <td>{s.location ?? '—'}</td>
                <td>{s.type === 'drop-in' ? 'Drop-in' : s.type === 'request' ? 'Request' : 'TBD'}</td>
                <td>{tutorLabel(s, tutors)}</td>
                <td className="actions">
                  <button
                    className="btn btn-small"
                    onClick={() => openForm(s.id)}
                    disabled={deletingId === s.id}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(s)}
                    disabled={deletingId === s.id}
                  >
                    {deletingId === s.id ? 'Deleting...' : 'Del'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <div ref={formRef}>
          <SessionForm
            key={editing}
            session={editingSession}
            tutors={tutors}
            locations={locations}
            saving={saving}
            serverError={saveError}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}
    </main>
  )
}