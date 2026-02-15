export const baseHeaders: Record<string, string> = {
  "Content-Type": "application/json",
}

export const API_BASE = process.env.NEXT_PUBLIC_BACKEND_ENDPOINT || "http://localhost:5151"
