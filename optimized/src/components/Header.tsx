import { memo } from 'react'
import { NavLink } from 'react-router'
import { loadAnalyticsPage, loadReportPage } from '../pages/loaders'
import { FreshnessLabel } from './FreshnessLabel'

export const Header = memo(function Header({ loadedAt }: { loadedAt: number }) {
  return (
    <header className="header">
      <span className="brand">AgentGate</span>
      <nav className="nav" aria-label="Main">
        <NavLink to="/">Call log</NavLink>
        <NavLink to="/analytics" onMouseEnter={loadAnalyticsPage} onFocus={loadAnalyticsPage}>
          Analytics
        </NavLink>
        <NavLink to="/report" onMouseEnter={loadReportPage} onFocus={loadReportPage}>
          Report
        </NavLink>
      </nav>
      <FreshnessLabel loadedAt={loadedAt} />
    </header>
  )
})
