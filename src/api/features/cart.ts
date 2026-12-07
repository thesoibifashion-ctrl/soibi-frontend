// api/features/cart.ts

import { apiGet, apiPost, apiPatch, apiDelete } from "@/api/requests/auth";
import { publicApiPost } from "@/api/requests/public";
import { Favorite, Product } from "@/types/Index";
import { useQuery } from "@tanstack/react-query";


// ======================================================
// TYPES
// ======================================================

export interface CartItemPayload {
  productId?: string | null;
  productNameSnapshot?: string | null;
  imageUrlSnapshot?: string | null;
  quantity: number;
  selectedSize?: number | string | null;
  selectedColor?: string | null;
  selectedMaterial?: string | null;
  unitPriceSnapshot: number;
  customMeasurements?: Record<string, string | number> | null;
  customNotes?: string | null;
  receiptUrl?:string

  pricesSnapshot?: {
    name: string;
    amount: number;
    symbol: string;
    currency: string;
    currencyId: string;
  }[];
}

export interface GuestQuoteItem {
  productId?: string | null;
  productNameSnapshot?: string | null;
  imageUrlSnapshot?: string | null;
  shoeNameSnapshot?: string | null;
  toeStyleSnapshot?: string | null;
  size?: number | null;
  material?: string | null;
  color?: string | null;
  quantity: number;
  unitPriceSnapshot?: number | null;
  customMeasurements?: Record<string, string | number> | null;
  customNotes?: string | null;
}

export interface GuestQuotePayload {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  customerNotes?: string;
  items: GuestQuoteItem[];

  state?: string | null;
  city?: string | null;
  address?: string | null;
  receiptUrl?: string | null;
}

export interface CartItem {
  id: string;
  productId: string | null;
  productNameSnapshot: string | null;
  currency: string;
  imageUrlSnapshot: string | null;
  quantity: number;
  selectedSize: number | string | null;
  selectedColor: string | null;
  selectedMaterial: string | null;
  unitPriceSnapshot: number;
  customMeasurements?: Record<string, string | number> | null;
  customNotes?: string | null;

  pricesSnapshot?: {
    name: string;
    amount: number;
    symbol: string;
    currency: string;
    currencyId: string;
  }[];
}

export interface Cart {
  id: string;
  profileId: string;
  status: "active" | "submitted" | "abandoned";
  items: CartItem[];
  state?: string | null;
  city?: string | null;
  address?: string | null;
  selectedCurrency?:string;
  paymentUrl?: string | null;
  receiptUrl?: string | null;

  pricesSnapshot?: {
    name: string;
    amount: number;
    symbol: string;
    currency: string;
    currencyId: string;
  }[];
}

export interface CartHistory {
  id: string;
  originalCartId: string;
  profileId: string;
  items: CartItem[];
  totalSnapshot: number;
  completedAt: string;
  createdAt: string;
}


// ======================================================
// AUTHENTICATED CART
// ======================================================

// GET /api/cart
export const getCart = () => {
  return apiGet<Cart>("/api/cart");
};


// POST /api/cart/items
export const addCartItem = (payload: CartItemPayload) => {
  return apiPost<Cart>("/api/cart/items", payload);
};


// PATCH /api/cart/items/:id
export const updateCartItem = (
  id: string,
  payload: {
    quantity?: number;
    selectedSize?: number | string | null;
    selectedColor?: string | null;
    selectedMaterial?: string | null;
  }
) => {
  return apiPatch<Cart>(`/api/cart/items/${id}`, payload);
};


// DELETE /api/cart/items/:id
export const removeCartItem = (id: string) => {
  return apiDelete<Cart>(`/api/cart/items/${id}`);
};


// DELETE /api/cart
export const clearCart = () => {
  return apiDelete<Cart>("/api/cart");
};


// POST /api/cart/submit
export const submitCart = (payload: {
  contactMethod: "email" | "whatsapp";
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  state?: string;
  city?: string;
  address?: string;
  phoneNumber?: string;
  items?:CartItemPayload[];
  receiptUrl?:string
}) => {
  return apiPost<{
    submittedCartId: string;
    historyId: string;
    newActiveCartId: string;
  }>("/api/cart/submit", payload);
};


// GET /api/cart/history
export const getCartHistory = () => {
  return apiGet<CartHistory[]>("/api/cart/history");
};


// GET /api/cart/history/:id
export const getCartHistoryById = (id: string) => {
  return apiGet<CartHistory>(`/api/cart/history/${id}`);
};


// PATCH /api/cart/history/:id/receipt
export const updateCartHistoryReceipt = (
  id: string,
  payload: {
    receiptUrl: string | null;
    receiptPublicId?: string | null;
  }
) => {
  return apiPatch<CartHistory>(
    `/api/cart/history/${id}/receipt`,
    payload
  );
};


export const updateCartAddress = (payload: {
  state?: string | null;
  city?: string | null;
  address?: string | null;
  paymentUrl?: string | null;
  receiptUrl?: string | null;
  selectedCurrency?: string | null;
}) => {
  return apiPatch<Cart>("/api/cart", payload);
};

// ======================================================
// GUEST QUOTE
// ======================================================

// POST /api/quotes
export const createGuestQuote = (payload: GuestQuotePayload) => {
  return publicApiPost("/api/quotes", payload);
};


// ======================================================
// FAVORITES
// ======================================================

// GET /api/favorites
export const getFavorites = () => {
  return apiGet<Favorite[]>("/api/favorites");
};
export const useFavorites = (enabled = true) => {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: getFavorites,
    enabled,
  });
};

// POST /api/favorites/:productId
export const addFavorite = (productId: string) => {
  return apiPost(`/api/favorites/${productId}`, {});
};


// DELETE /api/favorites/:productId
export const removeFavorite = (productId: string) => {
  return apiDelete(`/api/favorites/${productId}`);
};

export const preparePaystackPayment = (payload: {
  contactMethod: "email" | "whatsapp";
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  state?: string;
  city?: string;
  address?: string;
  phoneNumber?: string;
  items?: CartItemPayload[];
  historyId?: string;
  guestPaymentToken?: string;
}) => apiPost<{ historyId: string; orderNumber: string; guestPaymentToken?: string }>(
  "/api/payments/paystack/prepare", payload
);

export const initializePaystackOrder = (historyId: string, guestPaymentToken?: string) =>
  apiPost<{
    accessCode?: string;
    reference?: string;
    authorizationUrl?: string;
    paymentStatus?: "paid";
  }>("/api/payments/paystack/initialize", {
    historyId,
    ...(guestPaymentToken ? { guestPaymentToken } : {}),
  });

export const verifyPaystackPayment = (reference: string) => {
  return apiGet<{
    historyId: string;
    orderNumber: string | null;
    paymentStatus: "paid" | "unpaid";
    paystackStatus: string;
    amountPaid: number;
    currency: string;
  }>(`/api/payments/paystack/verify/${encodeURIComponent(reference)}`);
};
