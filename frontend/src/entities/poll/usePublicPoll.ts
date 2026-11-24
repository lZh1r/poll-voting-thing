import { useEffect, useState } from "react"
import { ApiError } from "@/shared/lib/api"
import { errorMessage } from "@/shared/lib/errors"
import { pollRepository } from "./repository"
import type { PublicPoll } from "./model"

export function usePublicPoll(pollId: string | undefined) {
    const [state, setState] = useState<{ poll: PublicPoll | null; loading: boolean; error: string | null; missing: boolean }>({ poll: null, loading: true, error: null, missing: false })
    const [revision, setRevision] = useState(0)
    useEffect(() => {
        let cancelled = false
        if (!pollId) { queueMicrotask(() => { if (!cancelled) setState({ poll: null, loading: false, error: null, missing: true }) }); return }
        void pollRepository.getPublic(pollId).then(
            poll => { if (!cancelled) setState({ poll, loading: false, error: null, missing: false }) },
            cause => { if (!cancelled) setState({ poll: null, loading: false, error: cause instanceof ApiError && cause.status === 404 ? null : errorMessage(cause), missing: cause instanceof ApiError && cause.status === 404 }) },
        )
        return () => { cancelled = true }
    }, [pollId, revision])
    return { ...state, reload: () => { setState(current => ({ ...current, loading: true })); setRevision(current => current + 1) } }
}
