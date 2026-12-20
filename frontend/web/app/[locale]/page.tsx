import { Hero } from "@/components/home/hero";

/**
 * Strona główna sklepu: hero (#496).
 *
 * Plik trasy tylko komponuje sekcję — stan backendu mieszka pod `/status`.
 */
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
    </main>
  );
}
