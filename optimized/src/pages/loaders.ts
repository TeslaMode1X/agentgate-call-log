/** Shared by React.lazy and by the navigation, which preloads a page when its link is hovered. */
export const loadAnalyticsPage = () => import('./AnalyticsPage')
export const loadReportPage = () => import('./ReportPage')
