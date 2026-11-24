import { createContext, useContext } from "react"
import type { Poll, PollCreate, PollOptionDraft, PollStatus } from "./model"

export interface PollState {
    polls: Poll[]
    isLoading: boolean
    error: string | null
}

export interface PollContextValue extends PollState {
    reload: () => void
    getPoll: (pollId: string) => Promise<Poll>
    createPoll: (data: PollCreate) => Promise<Poll>
    updateOptions: (pollId: string, options: PollOptionDraft[]) => Promise<Poll>
    setStatus: (pollId: string, status: PollStatus) => Promise<Poll>
    deletePoll: (pollId: string) => Promise<void>
}

export const PollContext = createContext<PollContextValue | null>(null)

export function usePolls(): PollContextValue {
    const context = useContext(PollContext)
    if (!context) throw new Error("PollProvider не подключён")
    return context
}
