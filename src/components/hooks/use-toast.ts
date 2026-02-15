import { toast as sonnerToast } from "sonner"

interface ToastOptions {
  title?: string
  description?: string
  variant?: "default" | "destructive"
}

/**
 * Compatibility wrapper around sonner's toast to match old shadcn use-toast API.
 */
export function toast({ title, description, variant }: ToastOptions) {
  const message = title || ""
  const opts = { description }

  if (variant === "destructive") {
    sonnerToast.error(message, opts)
  } else {
    sonnerToast(message, opts)
  }
}
