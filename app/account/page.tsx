// /account: your profile and the delete button. Not for search engines.
import type { Metadata } from "next";
import { AccountView } from "./AccountView";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <main className="flex max-w-2xl flex-col gap-6">
      <h1 className="display text-3xl sm:text-4xl">Account</h1>
      <AccountView />
    </main>
  );
}
