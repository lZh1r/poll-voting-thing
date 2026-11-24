import { useEffect, useState } from "react"
import { ApiError } from "@/shared/lib/api"
import { errorMessage } from "@/shared/lib/errors"
import { usePolls } from "./context"

export function usePollDetails(pollId: string | undefined) {
    const { polls, getPoll } = usePolls()
    const [state, setState] = useState<{ loading: boolean; error: string | null; missing: boolean }>({ loading: true, error: null, missing: false })
    const [revision, setRevision] = useState(0)
    useEffect(() => {
        let cancelled = false
        const request = pollId ? getPoll(pollId) : Promise.resolve(null)
        void request.then(
            () => { if (!cancelled) setState({ loading: false, error: null, missing: !pollId }) },
            cause => {
                if (!cancelled) setState({ loading: false, error: cause instanceof ApiError && cause.status === 404 ? null : errorMessage(cause), missing: cause instanceof ApiError && cause.status === 404 })
            },
        )
        return () => { cancelled = true }
    }, [getPoll, pollId, revision])
    return { poll: state.missing ? undefined : polls.find(poll => poll.id === pollId && poll.options.length > 0), isLoading: state.loading, error: state.error, reload: () => { setState({ loading: true, error: null, missing: false }); setRevision(current => current + 1) } }
}
