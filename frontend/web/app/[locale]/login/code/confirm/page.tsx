import { LoginCodeConfirmForm } from "@/components/auth/login-code-confirm-form";

/**
 * Strona wpisania jednorazowego kodu logowania pod prefiksem języka.
 *
 * Plik trasy tylko komponuje sekcję i layout — żadnych wywołań API ani logiki.
 */
export default function LoginCodeConfirmPage() {
  return (
    <main className="w-full p-5 sm:px-10 sm:py-7">
      <LoginCodeConfirmForm />
    </main>
  );
}
