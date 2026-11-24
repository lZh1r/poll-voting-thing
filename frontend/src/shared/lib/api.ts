import { z } from "zod"
import { authFetch } from "./useAuthFetch"

export class ApiError extends Error {
    readonly status: number
    constructor(message: string, status: number) {
        super(message)
        this.status = status
    }
}

export async function responseError(response: Response): Promise<ApiError> {
    const body: unknown = await response.json().catch(() => null)
    let message = response.status === 401 ? "Войдите в аккаунт, чтобы продолжить." : response.status === 403 ? "У вас нет доступа к этим данным." : response.status === 404 ? "Запись не найдена." : "Не удалось выполнить запрос. Попробуйте ещё раз."
    if (body && typeof body === "object" && "detail" in body) {
        const detail = body.detail
        if (typeof detail === "string") message = detail
        else if (Array.isArray(detail)) {
            const issues = detail.filter((item): item is { loc: (string | number)[]; msg: string } =>
                item && typeof item === "object" && Array.isArray(item.loc) && typeof item.msg === "string")
            if (issues.length) message = issues.map(item => `${item.loc.slice(1).join(".") || "Запрос"}: ${item.msg}`).join("; ")
        }
    }
    return new ApiError(message, response.status)
}

export async function apiRequest<Schema extends z.ZodType>(path: string, schema: Schema, init?: RequestInit): Promise<z.output<Schema>> {
    let response: Response
    try {
        response = await authFetch(path, { ...init, headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } })
    } catch {
        throw new ApiError("Не удалось связаться с сервером. Проверьте подключение и повторите попытку.", 0)
    }
    if (!response.ok) {
        throw await responseError(response)
    }
    if (response.status === 204) return schema.parse(undefined)
    try { return schema.parse(await response.json()) }
    catch { throw new ApiError("Сервер вернул данные в неожиданном формате.", 0) }
}
