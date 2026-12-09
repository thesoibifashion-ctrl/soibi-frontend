const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
import { trackedFetch } from "@/lib/network-status";
import { authStorage, isAuthSessionEndpoint } from "@/lib/auth-storage";

type RequestOptions = RequestInit & {
  accessToken?: string;
};

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { accessToken, headers, ...requestOptions } = options;

  const token = accessToken ?? authStorage.getToken();
  const response = await trackedFetch(`${API_URL}${endpoint}`, {
    ...requestOptions,
    headers: {
      ...headers,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if ((response.status === 401 || response.status === 403) && !isAuthSessionEndpoint(endpoint)) {
    authStorage.clearIfTokenMatches(token);
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}
