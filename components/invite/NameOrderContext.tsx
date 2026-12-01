"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { NameOrder } from "@/lib/types";

/** The invitation's name order (lib/couple.ts), for pieces like the
 * openings that only receive the two names. Set by InvitationView. */
const Ctx = createContext<NameOrder | undefined>(undefined);

export function NameOrderProvider({ value, children }: { value: NameOrder | undefined; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNameOrder(): NameOrder | undefined {
  return useContext(Ctx);
}
