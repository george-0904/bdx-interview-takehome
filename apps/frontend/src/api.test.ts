import { afterEach, describe, expect, it, vi } from "vitest";
import { createPalindrome, resolveApiUrl } from "./api.js";

describe("api client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts the palindrome word in the expected request body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        id: "palindrome-1",
        word: "level",
        createdAt: "2026-06-24T15:00:00.000Z",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createPalindrome("level");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/palindromes");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ word: "level" }));
  });

  it("uses same-origin requests by default", () => {
    expect(resolveApiUrl()).toBe("");
  });
});

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": "application/json",
    },
    ...init,
  });
}
