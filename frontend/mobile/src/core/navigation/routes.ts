/**
 * Centralna mapa tras aplikacji.
 *
 * Dlaczego istnieje:
 * unikamy stringów typu "/login" porozrzucanych po kodzie.
 */
export const routes = {
  index: "/",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  mfa: "/mfa",
  profile: "/profile",
  addresses: "/addresses",
  cart: "/cart",
  favorites: "/favorites",
  orders: "/orders",
  settings: "/settings",
  menu: "/menu",
  account: "/account",
  accountSettings: "/account-settings",
  products: "/products",
  categoryProducts: (slug: string) =>
    `/products?category=${encodeURIComponent(slug)}` as const,
  productDetail: (slug: string) => `/products/${slug}` as const,
  orderDetail: (number: string) => `/orders/${number}` as const,
} as const;
