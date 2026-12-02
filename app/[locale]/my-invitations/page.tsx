import type { Metadata } from "next";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { CLIENT_BASE, pickMessages } from "@/lib/i18n/clientMessages";
import MyInvitations from "./MyInvitations";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "myInvitations" });
  // Personal to each device: nothing here for search engines.
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

/**
 * "My invitations": the invitations remembered on this device (bought or
 * edited here — lib/myInvitations), each with Open & share / Edit / RSVPs,
 * and "Lost your edit link?" — recover it with the invitation link and the
 * payment ID from the Razorpay receipt (app/api/recover-edit-link).
 */
export default async function MyInvitationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, [...CLIENT_BASE, "myInvitations"])}>
      <MyInvitations />
    </NextIntlClientProvider>
  );
}
