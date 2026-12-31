import { useEffect, useState } from 'react'
import { useAppStore } from '@/store'
import { useAuth } from '@/contexts/AuthContext-unified'
import { branchesService } from '@/services/branches'

type Option = { _id: string; name: string; slug?: string }

/**
 * The campus the attendance screens work on. It follows the campus chosen in
 * the sidebar; someone on "All campuses" picks one here, and everyone else
 * gets their own campus.
 */
export function useCampus() {
  const { currentUser, selectedBranch, branches } = useAppStore()
  const { hasPermission } = useAuth()
  const canPick = hasPermission('branches:view-all') && !selectedBranch

  const ownBranch: any = (currentUser as any)?.branch
  const ownId: string = typeof ownBranch === 'object' ? ownBranch?._id || '' : ownBranch || ''
  const ownName: string = typeof ownBranch === 'object' ? ownBranch?.name || '' : ''

  const [picked, setPicked] = useState('')
  const [fetched, setFetched] = useState<Option[]>([])

  useEffect(() => {
    if (!canPick || branches.length > 0) return
    branchesService
      .getBranchesForSelector()
      .then((list: Option[]) => setFetched(list))
      .catch(() => {})
  }, [canPick, branches.length])

  const options: Option[] = branches.length > 0 ? (branches as Option[]) : fetched
  const campusId = selectedBranch?._id || picked || ownId || options[0]?._id || ''
  const campusName =
    selectedBranch?.name ||
    options.find((o) => o._id === campusId)?.name ||
    (campusId === ownId ? ownName : '')

  return { campusId, campusName, options, canPick, setCampusId: setPicked }
}

export type Campus = ReturnType<typeof useCampus>
