import { RegisterForm } from "@/components/auth/register-form";

/**
 * Strona rejestracji pod prefiksem języka.
 *
 * Plik trasy tylko komponuje sekcję i layout — żadnych wywołań API ani logiki.
 */
export default function RegisterPage() {
  return (
    <main className="w-full p-5 sm:px-10 sm:py-7">
      <RegisterForm />
    </main>
  );
}
