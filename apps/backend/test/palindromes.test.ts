import { v7 as uuidv7 } from "uuid";
import { describe, expect, it } from "vitest";
import type { CreatePalindromeInput, Palindrome, PalindromeRepository } from "../src/palindromes.js";
import { createPalindrome, listPalindromes } from "../src/palindromes.js";

describe("palindromes service", () => {
  it("accepts palindromes while ignoring case, spaces, and punctuation", async () => {
    const repository = new MemoryPalindromeRepository();

    const palindrome = await createPalindrome(repository, {
      word: "A man, a plan, a canal: Panama!",
    });

    expect(palindrome.word).toBe("A man, a plan, a canal: Panama!");
  });

  it("rejects words that are not palindromes after normalization", async () => {
    const repository = new MemoryPalindromeRepository();

    await expect(createPalindrome(repository, { word: "hello" })).rejects.toMatchObject({
      status: 400,
      message: "Word must be a palindrome.",
    });
  });

  it("rejects duplicate palindromes", async () => {
    const repository = new MemoryPalindromeRepository();

    const palindrome = await createPalindrome(repository, { word: "level" });

    expect(palindrome.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    await expect(createPalindrome(repository, { word: "level" })).rejects.toMatchObject({
      status: 409,
      message: "Palindrome has already been saved.",
    });
  });

  it("rejects duplicate palindromes using normalized values", async () => {
    const repository = new MemoryPalindromeRepository();

    await createPalindrome(repository, { word: "Racecar" });

    await expect(createPalindrome(repository, { word: "race car!" })).rejects.toMatchObject({
      status: 409,
      message: "Palindrome has already been saved.",
    });
  });

  it("returns paginated palindromes in newest-first order", async () => {
    const repository = new MemoryPalindromeRepository();

    await createPalindrome(repository, { word: "level" });
    await createPalindrome(repository, { word: "radar" });
    await createPalindrome(repository, { word: "civic" });

    const page = await listPalindromes(repository, { page: "2", pageSize: "2" });

    expect(page).toMatchObject({
      page: 2,
      pageSize: 2,
      total: 3,
      items: [{ word: "level" }],
    });
  });
});

class MemoryPalindromeRepository implements PalindromeRepository {
  private palindromes: Palindrome[] = [];

  async insert(input: CreatePalindromeInput): Promise<Palindrome> {
    if (this.palindromes.some((item) => item.normalizedWord === input.normalizedWord)) {
      throw Object.assign(new Error("duplicate"), { code: "23505" });
    }

    const palindrome: Palindrome = {
      id: uuidv7(),
      word: input.word,
      normalizedWord: input.normalizedWord,
      createdAt: new Date(Date.now() + this.palindromes.length).toISOString(),
    };

    this.palindromes.unshift(palindrome);
    return palindrome;
  }

  async list(limit: number, offset: number): Promise<{ items: Palindrome[]; total: number }> {
    return {
      items: this.palindromes.slice(offset, offset + limit),
      total: this.palindromes.length,
    };
  }
}
