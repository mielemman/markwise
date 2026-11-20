import { createContext, useContext } from "react";

export const ConfirmContext = createContext(null);

/**
 * Returns confirm(options) => Promise<boolean>. Resolves true when the
 * user picks the confirm button, false on cancel / Escape / backdrop.
 * Options: { title, message, confirmLabel, cancelLabel, variant }.
 */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return confirm;
}
