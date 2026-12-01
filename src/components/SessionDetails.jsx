import { useNavigate, useParams } from 'react-router'
import { formatWhen, tutorLabel } from '../utils'
import NotFound from './NotFound'

const REQUEST_FORM_URL =
  'https://forms.cloud.microsoft/pages/responsepage.aspx?id=Mn3Vp_fKjUmhj-Qp-N8faBkabvyqqIFHqiRsNKjqj5xUNEtUSzJYMjdKOUVRME41VkpTNVpOU001SCQlQCN0PWcu&route=shorturl'

export default function SessionDetails({ sessions, tutors }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const session = sessions.find((s) => s.id === Number(id))

  if (!session) return <NotFound message={`No tutoring session with id ${id}.`} />

  // Go back to wherever the user came from (keeps search filters); fall back to home.
  const onBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))

  const tutor = tutors.find((t) => t.id === session.tutorId)
  const typeLabel =
    session.type === 'request' ? 'Available by request'
    : session.type === 'tbd' ? 'TBD'
    : 'Drop-in'

  return (
    <main className="page">
      <button className="btn-link" onClick={onBack}>← Back to results</button>
      <h2>{session.courses.join(', ')} Tutoring</h2>
      <dl className="details">
        <dt>Day / Time</dt><dd>{formatWhen(session)} (Central)</dd>
        <dt>Location</dt><dd>{session.location ?? '—'}</dd>
        <dt>Type</dt><dd>{typeLabel}</dd>
        <dt>Tutor</dt><dd>{tutorLabel(session, tutors)}</dd>
        {tutor && (<><dt>Contact</dt><dd>{tutor.email}</dd></>)}
        <dt>Subject</dt><dd>{session.subject}</dd>
        <dt>Courses</dt><dd>{session.courses.join(', ')}</dd>
      </dl>
      {session.type === 'request' && (
        <p className="notice">
          Requests need 72 hours' notice.{' '}
          <a href={REQUEST_FORM_URL} target="_blank" rel="noreferrer">Open UE's request form</a>
        </p>
      )}
      <p className="tip">Tip: Bring your course materials and specific questions.</p>
    </main>
  )
}