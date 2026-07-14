export interface Palindrome {
  id: string;
  word: string;
  createdAt: string;
}

export interface PalindromePage {
  items: Palindrome[];
  page: number;
  pageSize: number;
  total: number;
}

const CONFIGURED_API_URL = import.meta.env.VITE_API_URL?.trim();

export async function listPalindromes(page: number, pageSize: number): Promise<PalindromePage> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  return request<PalindromePage>(`/palindromes?${params}`);
}

export async function createPalindrome(word: string): Promise<Palindrome> {
  return request<Palindrome>("/palindromes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ word }),
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${resolveApiUrl()}${path}`, init);
  const body = (await response.json()) as unknown;

  if (!response.ok) {
    throw new Error(getResponseError(body));
  }

  return body as T;
}

export function resolveApiUrl(): string {
  if (CONFIGURED_API_URL) {
    return CONFIGURED_API_URL.replace(/\/$/, "");
  }

  return "";
}

function getResponseError(body: unknown): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }

  return "Request failed.";
}
