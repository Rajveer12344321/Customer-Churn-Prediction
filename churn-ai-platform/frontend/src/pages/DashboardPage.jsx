import { createElement } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Activity, ArrowUpRight, Clock3, ShieldCheck, Sparkles, TrendingDown, TrendingUp, Users } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { RiskDistributionChart } from '@/components/charts/RiskDistributionChart'
import { TrendChart } from '@/components/charts/TrendChart'
import { getDashboard, getHistory } from '@/services/dashboardService'
import { useApiHealth } from '@/hooks/useApiHealth'
import { formatDateTime, formatNumber, formatPercent } from '@/utils/formatters'

function MetricCard({ title, value, hint, icon: Icon, tone = 'blue', trend = 'Updated', delay = 0 }) {
  const tones = {
    blue: 'bg-blue-50 text-[#0A84FF] dark:bg-blue-950/40',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40',
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
    >
      <Card className="relative overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-[0_22px_48px_rgba(34,59,112,0.15)]">
        <div className="absolute -right-9 -top-9 h-24 w-24 rounded-full bg-gradient-to-br from-[#0A84FF]/20 to-[#5E5CE6]/20 blur-xl" />
        <div className="relative flex items-start justify-between gap-3"><div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>{createElement(Icon, { size: 19 })}</div><span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><TrendingUp size={13}/>{trend}</span></div>
        <p className="relative mt-4 text-xs uppercase tracking-[0.14em] text-[#68708a] dark:text-slate-400">{title}</p>
        <p className="relative mt-3 text-3xl font-semibold text-[#1D1D1F] dark:text-white">{value}</p>
        <p className="relative mt-2 text-sm text-[#68708a] dark:text-slate-400">{hint}</p>
      </Card>
    </motion.div>
  )
}

export default function DashboardPage() {
  const healthQuery = useApiHealth()
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 24],
    queryFn: () => getDashboard(24),
  })

  const historyQuery = useQuery({
    queryKey: ['recent-history'],
    queryFn: () => getHistory(8, 0),
  })

  if (dashboardQuery.isLoading) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-80" />
      </div>
    )
  }

  if (dashboardQuery.isError) {
    return <ErrorState description={dashboardQuery.error.message} onRetry={dashboardQuery.refetch} />
  }

  const dashboard = dashboardQuery.data
  const historyRows = historyQuery.data?.history || []
  const risks = dashboard.risk_distribution || {}
  const responseMs = historyRows.length ? historyRows.reduce((sum, row) => sum + Number(row.latency_ms || 0), 0) / historyRows.length : 0
  const metrics = [
    { title: 'Total customers', value: formatNumber(dashboard.total_customers), hint: 'Customer records in the workspace', icon: Users, tone: 'blue', trend: 'Live' },
    { title: 'Active Customers', value: formatNumber(dashboard.total_customers - (risks.high || 0)), hint: 'Customers outside the high-risk segment', icon: Activity, tone: 'green', trend: 'Healthy' },
    { title: 'High Risk Customers', value: formatNumber(dashboard.high_risk_count), hint: 'Customers needing retention attention', icon: TrendingUp, tone: 'rose', trend: `${formatPercent(dashboard.high_risk_percentage / 100)}` },
    { title: 'Low Risk Customers', value: formatNumber(risks.low || 0), hint: 'Customers with stable profiles', icon: TrendingDown, tone: 'green', trend: 'Stable' },
    { title: 'Avg. Churn Probability', value: formatPercent(dashboard.churn_rate), hint: 'Portfolio-level predicted churn signal', icon: Sparkles, tone: 'violet', trend: 'AI' },
    { title: 'AI Model Health', value: healthQuery.isLoading ? 'Checking…' : healthQuery.data?.system?.api_status === 'OK' ? 'Healthy' : 'Needs review', hint: healthQuery.isLoading ? 'Checking live service status' : 'Live inference service status', icon: ShieldCheck, tone: healthQuery.data?.system?.api_status === 'OK' ? 'green' : 'amber', trend: healthQuery.data?.system?.api_status === 'OK' ? 'Online' : 'Check status' },
    { title: 'Avg. Response Time', value: `${responseMs.toFixed(1)} ms`, hint: 'Average of recent prediction responses', icon: Clock3, tone: 'amber', trend: 'Fast' },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-medium text-[#0A84FF]">Business overview</p><h1 className="mt-1 text-2xl font-bold text-[#1D1D1F] dark:text-white">Customer retention command center</h1><p className="mt-1 text-sm text-[#68708a] dark:text-slate-400">Monitor customer health and prioritize the right retention action.</p></div><a href="/prediction" className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#0A84FF] to-[#5E5CE6] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(10,132,255,0.25)]">New Prediction <ArrowUpRight size={16}/></a></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => <MetricCard key={metric.title} {...metric} delay={index * .04} />)}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card title="Prediction Trend" subtitle="Rolling 24h event throughput" className="stagger-fade">
          <TrendChart data={dashboard.prediction_trend || dashboard.trend || []} />
        </Card>
        <Card title="Risk Distribution" subtitle="Current model risk segmentation" className="stagger-fade">
          <RiskDistributionChart data={dashboard.risk_distribution || {}} />
        </Card>
      </div>

      <Card title="Recent predictions" subtitle="Latest events from prediction history" className="stagger-fade">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/90 text-[#69708b] dark:border-slate-700 dark:text-slate-400">
                <th className="py-3 pr-3">Customer</th>
                <th className="py-3 pr-3">Risk</th>
                <th className="py-3 pr-3">Probability</th>
                <th className="py-3 pr-3">Latency</th>
                <th className="py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {historyRows.map((row) => (
                <tr key={`${row.customer_id}-${row.timestamp}`} className="border-b border-slate-100 text-[#22252f] dark:border-slate-800 dark:text-slate-200">
                  <td className="py-3 pr-3">{row.customer_id}</td>
                  <td className="py-3 pr-3">{row.risk_level || row.risk || '--'}</td>
                  <td className="py-3 pr-3">{formatPercent(row.probability)}</td>
                  <td className="py-3 pr-3">{Number(row.latency_ms || 0).toFixed(1)} ms</td>
                  <td className="py-3">{formatDateTime(row.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
