import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";
import { Card } from "@/components/ui";
import { Footer, SiteHeader } from "@/components/site-chrome";
import { getSession } from "@/lib/auth";

export default async function ForgotPasswordPage() {
  const session = await getSession();
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={session} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card>
          <h1 className="font-display text-3xl tracking-wide">Forgot password</h1>
          <p className="mt-1 mb-6 text-sm text-mist">
            Enter the email on the account. If it matches, a one-time link arrives and expires in one hour.
          </p>
          <ForgotPasswordForm />
          <p className="mt-4 text-sm text-mist">
            <Link className="text-amber" href="/login">
              Back to log in
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
