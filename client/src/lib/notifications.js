import { toast } from "sonner";

export function notifySuccess(message) {
  toast.success(message, { id: "app-notification" });
}
