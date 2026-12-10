import { LoginForm } from "@/components/auth/login-form";

/**
 * Strona logowania pod prefiksem języka.
 *
 * Plik trasy tylko komponuje sekcję i layout — żadnych wywołań API ani logiki.
 */
export default function LoginPage() {
  return (
    <main className="w-full p-5 sm:px-10 sm:py-7">
      <LoginForm />
    </main>
  );
}
