import { describe, expect, test } from "bun:test";

import {
  MAX_GUEST_FAVORITES_SLUGS,
  createMemoryGuestFavoritesStorage,
  normalizeGuestFavoriteSlugs,
  readGuestCartToken,
  readGuestFavoriteSlugs,
  removeGuestFavoriteSlug,
  writeGuestCartToken,
  writeGuestFavoriteSlugs,
} from "./guest-favorites";

describe("guest-favorites", () => {
  test("normalizes slugs by trimming, deduplicating and preserving order", () => {
    expect(
      normalizeGuestFavoriteSlugs([
        "  ring-gold  ",
        "",
        "necklace-silver",
        "ring-gold",
        "earrings-pearl",
      ]),
    ).toEqual(["ring-gold", "necklace-silver", "earrings-pearl"]);
  });

  test("caps normalized slugs at MAX_GUEST_FAVORITES_SLUGS", () => {
    const many = Array.from(
      { length: MAX_GUEST_FAVORITES_SLUGS + 10 },
      (_, index) => `product-${index}`,
    );

    const normalized = normalizeGuestFavoriteSlugs(many);

    expect(normalized).toHaveLength(MAX_GUEST_FAVORITES_SLUGS);
    expect(normalized[0]).toBe("product-0");
    expect(normalized[MAX_GUEST_FAVORITES_SLUGS - 1]).toBe(
      `product-${MAX_GUEST_FAVORITES_SLUGS - 1}`,
    );
  });

  test("reads empty list when storage is empty or contains invalid JSON", () => {
    const storage = createMemoryGuestFavoritesStorage();
    expect(readGuestFavoriteSlugs(storage)).toEqual([]);

    const brokenStorage = createMemoryGuestFavoritesStorage("{invalid");
    expect(readGuestFavoriteSlugs(brokenStorage)).toEqual([]);
  });

  test("writes and removes slugs in storage", () => {
    const storage = createMemoryGuestFavoritesStorage();

    writeGuestFavoriteSlugs(["ring-gold", "necklace-silver"], storage);
    expect(readGuestFavoriteSlugs(storage)).toEqual([
      "ring-gold",
      "necklace-silver",
    ]);

    const updated = removeGuestFavoriteSlug("ring-gold", storage);
    expect(updated).toEqual(["necklace-silver"]);
    expect(readGuestFavoriteSlugs(storage)).toEqual(["necklace-silver"]);
  });

  test("reads and writes guest cart token", () => {
    const storage = createMemoryGuestFavoritesStorage();
    expect(readGuestCartToken(storage)).toBeNull();

    writeGuestCartToken("  cart-token-123  ", storage);
    expect(readGuestCartToken(storage)).toBe("cart-token-123");

    writeGuestCartToken("   ", storage);
    expect(readGuestCartToken(storage)).toBe("cart-token-123");
  });
});
