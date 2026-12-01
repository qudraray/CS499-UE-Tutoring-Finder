import { Link } from 'react-router'

export default function NotFound({ message = "That page doesn't exist." }) {
  return (
    <main className="page">
      <h2>Not found</h2>
      <p className="muted">{message}</p>
      <Link to="/" className="btn-link">← Back to Find Tutoring</Link>
    </main>
  )
}
