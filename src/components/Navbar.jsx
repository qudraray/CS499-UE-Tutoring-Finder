import { NavLink } from 'react-router'

const navClass = ({ isActive }) => (isActive ? 'nav-btn active' : 'nav-btn')

export default function Navbar() {
  return (
    <header className="navbar">
      <h1 className="brand">UE Tutoring Finder</h1>
      <nav>
        <NavLink to="/" end className={navClass}>
          Find Tutoring
        </NavLink>
        <NavLink to="/manage" className={navClass}>
          Manage
        </NavLink>
      </nav>
    </header>
  )
}
