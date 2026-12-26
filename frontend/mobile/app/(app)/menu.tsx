import { CategoryMenu } from "@features/catalog/components/CategoryMenu";

/**
 * Trasa menu kategorii, pokazywana jako arkusz (`formSheet` w `_layout.tsx`).
 *
 * Grupa `(app)` jest tymczasowa: #498 przenosi menu do `(public)`.
 */
export default function MenuRoute() {
  return <CategoryMenu />;
}
