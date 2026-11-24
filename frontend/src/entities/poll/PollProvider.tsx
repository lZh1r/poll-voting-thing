import { useCallback, useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { useSession } from "@/entities/user/context"
import { errorMessage } from "@/shared/lib/errors"
import { pollRepository } from "./repository"
import { PollContext } from "./context"
import type { PollContextValue, PollState } from "./context"
import type { Poll } from "./model"

export function PollProvider({ children }: { children: ReactNode }) {
    const { user, isLoading: sessionLoading } = useSession()
    const [state, setState] = useState<PollState>({ polls: [], isLoading: true, error: null })
    const requestId = useRef(0)

    const reload = useCallback(() => {
        const currentRequest = ++requestId.current
        if (!user) {
            return Promise.resolve().then(() => {
                if (currentRequest === requestId.current) setState({ polls: [], isLoading: false, error: null })
            })
        }
        return pollRepository.list().then(
            polls => {
                if (currentRequest === requestId.current) setState({ polls, isLoading: false, error: null })
            },
            cause => {
                if (currentRequest === requestId.current) {
                    setState({ polls: [], isLoading: false, error: errorMessage(cause) })
                }
            }
        )
    }, [user])

    useEffect(() => {
        if (!sessionLoading) void reload()
        return () => {
            requestId.current += 1
        }
    }, [reload, sessionLoading])

    const applyChange = useCallback((poll: Poll): Poll => {
        requestId.current += 1
        setState(current => ({ polls: [poll, ...current.polls.filter(item => item.id !== poll.id)], isLoading: false, error: null }))
        return poll
    }, [])
    const getPoll = useCallback(async (pollId: string) => applyChange(await pollRepository.get(pollId)), [applyChange])

    const value: PollContextValue = {
        ...state,
        isLoading: sessionLoading || state.isLoading,
        reload: () => {
            setState(current => ({ ...current, isLoading: true, error: null }))
            void reload()
        },
        getPoll,
        createPoll: async data => applyChange(await pollRepository.create(data)),
        updateOptions: async (pollId, options) => applyChange(await pollRepository.updateOptions(pollId, options)),
        setStatus: async (pollId, status) => applyChange(await pollRepository.setStatus(pollId, status)),
        deletePoll: async pollId => {
            await pollRepository.remove(pollId)
            requestId.current += 1
            setState(current => ({ ...current, polls: current.polls.filter(poll => poll.id !== pollId) }))
        },
    }

    return <PollContext.Provider value={value}>{children}</PollContext.Provider>
}
