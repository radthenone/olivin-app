import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_ROWS = 2;

/** Szkielet koszyka w trakcie ładowania: dwa wiersze pozycji i karta podsumowania. */
export function CartSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex flex-col gap-8 lg:flex-row lg:items-start"
    >
      <div className="flex min-w-0 flex-1 flex-col border-t border-border">
        {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
          <div
            className="flex gap-3.5 border-b border-border py-3.5"
            key={index}
          >
            <Skeleton className="size-21 shrink-0 rounded-lg" />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-lg lg:w-88 lg:shrink-0" />
    </div>
  );
}
