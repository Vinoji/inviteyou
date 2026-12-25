import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { CLIENT_BASE, pickMessages } from "@/lib/i18n/clientMessages";

/** Gives the client components inside it these messages, on top of the ones
 * every page has (lib/i18n/clientMessages). */
export default async function PageMessages({ groups, children }: { groups: string[]; children: ReactNode }) {
  const messages = await getMessages();
  return <NextIntlClientProvider messages={pickMessages(messages, [...CLIENT_BASE, ...groups])}>{children}</NextIntlClientProvider>;
}
