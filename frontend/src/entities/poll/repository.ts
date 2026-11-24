import { z } from "zod"
import { apiRequest } from "@/shared/lib/api"
import { pollCreateSchema, pollStatusSchema, publicPollSchema } from "./model"
import type { Poll, PollCreate, PollOptionDraft, PollStatus } from "./model"

const previewSchema = z.object({
    id: z.uuid(), owner_id: z.uuid(), title: z.string(), description: z.string(),
    status: pollStatusSchema, total_votes: z.number(), created_at: z.iso.datetime({ offset: true }),
})
const detailsSchema = previewSchema.extend({
    options: z.array(z.object({ id: z.uuid(), text: z.string(), votes: z.number() })),
})

function fromPreview(data: z.infer<typeof previewSchema>): Poll {
    return { id: data.id, title: data.title, description: data.description, status: data.status,
        totalVotes: data.total_votes, createdAt: new Date(data.created_at).toISOString(), options: [] }
}

function fromDetails(data: z.infer<typeof detailsSchema>): Poll {
    return { ...fromPreview(data), options: data.options }
}

export const pollRepository = {
    async list(): Promise<Poll[]> {
        const polls: Poll[] = []
        let page: z.infer<typeof previewSchema>[]
        do {
            page = await apiRequest(`/api/polls?offset=${polls.length}&limit=100`, z.array(previewSchema))
            polls.push(...page.map(fromPreview))
        } while (page.length === 100)
        return polls
    },
    async get(pollId: string): Promise<Poll> {
        return fromDetails(await apiRequest(`/api/polls/${encodeURIComponent(pollId)}`, detailsSchema))
    },
    async getPublic(pollId: string) {
        return apiRequest(`/api/votes/${encodeURIComponent(pollId)}`, publicPollSchema)
    },
    async create(input: PollCreate): Promise<Poll> {
        const data = pollCreateSchema.parse(input)
        return fromDetails(await apiRequest("/api/polls", detailsSchema, { method: "POST", body: JSON.stringify(data) }))
    },
    async updateOptions(pollId: string, drafts: PollOptionDraft[]): Promise<Poll> {
        return fromDetails(await apiRequest(`/api/polls/${encodeURIComponent(pollId)}`, detailsSchema,
            { method: "PATCH", body: JSON.stringify({ options: drafts.map(option => option.text) }) }))
    },
    async setStatus(pollId: string, status: PollStatus): Promise<Poll> {
        return fromDetails(await apiRequest(`/api/polls/${encodeURIComponent(pollId)}`, detailsSchema,
            { method: "PATCH", body: JSON.stringify({ status }) }))
    },
    async remove(pollId: string): Promise<void> {
        await apiRequest(`/api/polls/${encodeURIComponent(pollId)}`, z.void(), { method: "DELETE" })
    },
    async vote(pollId: string, optionId: string): Promise<void> {
        await apiRequest(`/api/votes/${encodeURIComponent(pollId)}`, z.object({ id: z.uuid() }),
            { method: "POST", body: JSON.stringify({ option_id: optionId }) })
    },
}
