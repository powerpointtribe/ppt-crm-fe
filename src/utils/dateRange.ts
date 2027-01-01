/**
 * Default start for an overview page: twelve months back from today.
 *
 * "Jan 1 of this year" was the old default, and it leaves every page empty at
 * the start of a new year. A rolling year always has something to show.
 * Returns YYYY-MM-DD in local time.
 */
export function defaultRangeStart(today: Date = new Date()): string {
  const start = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
  return start.toLocaleDateString('en-CA')
}
