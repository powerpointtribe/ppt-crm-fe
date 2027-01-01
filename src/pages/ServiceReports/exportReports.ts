import { serviceReportsService, ServiceReport, ServiceReportSearchParams, SERVICE_TAG_LABELS } from '@/services/service-reports'

const PAGE = 100

/** Every report matching the filters, oldest first (pages through the list). */
async function fetchAll(filters: ServiceReportSearchParams): Promise<ServiceReport[]> {
  const all: ServiceReport[] = []
  for (let page = 1; ; page++) {
    const res = await serviceReportsService.getServiceReports({
      ...filters,
      page,
      limit: PAGE,
      sortBy: 'date',
      sortOrder: 'asc',
    } as ServiceReportSearchParams)
    all.push(...res.items)
    if (!res.pagination?.hasNext || res.items.length === 0) break
  }
  return all
}

const campusName = (r: ServiceReport) => (typeof r.branch === 'object' && r.branch ? r.branch.name : '')

/**
 * Downloads the reports matching the current filters as an Excel file:
 * one row per service, then total / average / highest for the number columns.
 * Returns how many reports were exported.
 */
export async function exportServiceReports(
  filters: ServiceReportSearchParams,
  label: { campus?: string; from?: string; to?: string },
): Promise<number> {
  const reports = await fetchAll(filters)
  if (reports.length === 0) return 0

  const XLSX = await import('xlsx')

  const head = ['Date', 'Service', 'Campus', 'Tags', 'Total Attendance', 'Males', 'Females', 'Children', 'First Timers', 'Head count only', 'Reported by', 'Notes']
  const rows = reports.map((r) => [
    new Date(`${r.date.slice(0, 10)}T00:00:00`),
    (r.serviceName || '').trim(),
    campusName(r),
    (r.serviceTags || []).map((t) => SERVICE_TAG_LABELS[t] || t).join(', '),
    r.totalAttendance,
    r.numberOfMales,
    r.numberOfFemales,
    r.numberOfChildren,
    r.numberOfFirstTimers,
    r.headcountOnly ? 'Yes' : '',
    r.reportedBy ? `${r.reportedBy.firstName || ''} ${r.reportedBy.lastName || ''}`.trim() : '',
    (r.notes || '').trim(),
  ])

  const range = [label.from, label.to].filter(Boolean).join(' to ')
  const title = `${label.campus || 'All campuses'} — Service Reports${range ? `, ${range}` : ''}`
  const HEAD_ROW = 3 // 1-based row of the header
  const first = HEAD_ROW + 1
  const last = HEAD_ROW + rows.length
  const sheet = XLSX.utils.aoa_to_sheet([[title], [`${reports.length} services`], head, ...rows], { cellDates: true })

  // Summary rows as formulas, so they follow later edits to the sheet.
  const summary = [['Total', 'SUM'], ['Average per service', 'AVERAGE'], ['Highest', 'MAX']]
  summary.forEach(([name, fn], i) => {
    const row = last + 2 + i
    sheet[`D${row}`] = { t: 's', v: name }
    for (const col of ['E', 'F', 'G', 'H', 'I']) {
      sheet[`${col}${row}`] = { t: 'n', f: `${fn}(${col}${first}:${col}${last})`, z: fn === 'AVERAGE' ? '0.0' : '0' }
    }
  })
  sheet['!ref'] = `A1:L${last + 4}`
  for (let r = first; r <= last; r++) {
    const cell = sheet[`A${r}`]
    if (cell) cell.z = 'ddd d mmm yyyy'
  }
  sheet['!cols'] = [18, 40, 14, 24, 12, 9, 9, 9, 10, 11, 22, 50].map((wch) => ({ wch }))
  sheet['!autofilter'] = { ref: `A${HEAD_ROW}:L${last}` }

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Service Reports')
  const data = XLSX.write(book, { bookType: 'xlsx', type: 'array', cellDates: true })
  const slug = [label.campus || 'all-campuses', label.from, label.to].filter(Boolean).join('_').replace(/[^\w-]+/g, '-')
  const url = URL.createObjectURL(
    new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `service-reports_${slug}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return reports.length
}
