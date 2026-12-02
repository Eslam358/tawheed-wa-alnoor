import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import AccountNav from "@/components/account/AccountNav";

export default async function AccountLayout({ children }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:flex md:gap-8">
      <AccountNav name={session.user.name || session.user.email} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
