import { ApiError } from "./errors.js";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

export interface Palindrome {
  id: string;
  word: string;
  normalizedWord: string;
  createdAt: string;
}

export interface PublicPalindrome {
  id: string;
  word: string;
  createdAt: string;
}

export interface PalindromePage {
  items: PublicPalindrome[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CreatePalindromeInput {
  word: string;
  normalizedWord: string;
}

export interface PalindromeRepository {
  insert(input: CreatePalindromeInput): Promise<Palindrome>;
  list(limit: number, offset: number): Promise<{ items: Palindrome[]; total: number }>;
}

interface PaginationInput {
  page?: unknown;
  pageSize?: unknown;
}

export function normalizeForStorage(input: string): string {
  return input.toLowerCase().match(/[\p{Letter}\p{Number}]/gu)?.join("") ?? "";
}

export function isPalindromeForApi(input: string): boolean {
  const normalized = normalizeForStorage(input);
  return normalized.length > 0 && normalized === [...normalized].reverse().join("");
}

export function parsePagination(input: PaginationInput): { page: number; pageSize: number } {
  const page = parsePositiveInt(input.page, DEFAULT_PAGE);
  const pageSize = Math.min(parsePositiveInt(input.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

  return { page, pageSize };
}

export async function createPalindrome(
  repository: PalindromeRepository,
  input: unknown,
): Promise<PublicPalindrome> {
  const word = getWord(input);

  if (!isPalindromeForApi(word)) {
    throw new ApiError(400, "Word must be a palindrome.");
  }

  try {
    const palindrome = await repository.insert({
      word: word.trim(),
      normalizedWord: normalizeForStorage(word),
    });

    return toPublicPalindrome(palindrome);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "Palindrome has already been saved.");
    }

    throw error;
  }
}

export async function listPalindromes(
  repository: PalindromeRepository,
  input: PaginationInput,
): Promise<PalindromePage> {
  const { page, pageSize } = parsePagination(input);
  const offset = (page - 1) * pageSize;
  const { items, total } = await repository.list(pageSize, offset);

  return {
    items: items.map(toPublicPalindrome),
    page,
    pageSize,
    total,
  };
}

function getWord(input: unknown): string {
  if (!input || typeof input !== "object" || !("word" in input)) {
    throw new ApiError(400, "Request body must include a word.");
  }

  const word = (input as { word: unknown }).word;
  if (typeof word !== "string" || word.trim().length === 0) {
    throw new ApiError(400, "Word must not be empty.");
  }

  return word;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  const parsed = typeof value === "string" ? Number.parseInt(value, 10) : Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function toPublicPalindrome(palindrome: Palindrome): PublicPalindrome {
  return {
    id: palindrome.id,
    word: palindrome.word,
    createdAt: palindrome.createdAt,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === "23505"
  );
}
