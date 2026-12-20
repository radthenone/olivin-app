import { VerifyEmailForm } from "@/components/auth/verify-email-form";

/**
 * Strona potwierdzenia e-maila kodem pod prefiksem języka.
 *
 * Plik trasy tylko komponuje sekcję i layout — żadnych wywołań API ani logiki.
 */
export default function VerifyEmailPage() {
  return (
    <main className="w-full p-5 sm:px-10 sm:py-7">
      <VerifyEmailForm />
    </main>
  );
}
