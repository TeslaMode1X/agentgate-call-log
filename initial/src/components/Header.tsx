import { NavLink } from 'react-router'

export function Header({ secondsAgo }: { secondsAgo: number }) {
  return (
    <header className="header">
      <span className="brand">AgentGate</span>
      <nav className="nav" aria-label="Main">
        <NavLink to="/">Call log</NavLink>
        <NavLink to="/analytics">Analytics</NavLink>
        <NavLink to="/report">Report</NavLink>
      </nav>
      <span className="muted">Updated {secondsAgo} s ago</span>
    </header>
  )
}
