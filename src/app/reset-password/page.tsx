import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth-forms";
import { Card } from "@/components/ui";
import { Footer, SiteHeader } from "@/components/site-chrome";
import { getSession } from "@/lib/auth";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const session = await getSession();
  const { token } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={session} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card>
          <h1 className="font-display text-3xl tracking-wide">Choose a new password</h1>
          {token ? (
            <>
              <p className="mt-1 mb-6 text-sm text-mist">At least 8 characters. This link works once.</p>
              <ResetPasswordForm token={token} />
            </>
          ) : (
            <p className="mt-3 text-sm text-blood">This reset link is invalid or expired.</p>
          )}
          <p className="mt-4 text-sm text-mist">
            <Link className="text-amber" href="/forgot-password">
              Request a new link
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
