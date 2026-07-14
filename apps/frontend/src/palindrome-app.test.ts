import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Palindrome, PalindromePage } from "./api.js";
import type { PalindromeApp } from "./palindrome-app.js";

const apiMocks = vi.hoisted(() => ({
  createPalindrome: vi.fn<(word: string) => Promise<Palindrome>>(),
  listPalindromes: vi.fn<(page: number, pageSize: number) => Promise<PalindromePage>>(),
}));

vi.mock("./api.js", () => apiMocks);

describe("palindrome-app", () => {
  beforeAll(async () => {
    await import("./palindrome-app.js");
    await customElements.whenDefined("palindrome-app");
  });

  beforeEach(() => {
    apiMocks.createPalindrome.mockReset();
    apiMocks.listPalindromes.mockReset();

    apiMocks.listPalindromes.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("renders saved palindromes from the API", async () => {
    apiMocks.listPalindromes.mockResolvedValue({
      items: [
        {
          id: "palindrome-1",
          word: "level",
          createdAt: "2026-06-24T15:00:00.000Z",
        },
      ],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const element = await renderApp();

    expect(apiMocks.listPalindromes).toHaveBeenCalledWith(1, 5);
    expect(getText(element)).toContain("level");
    expect(getText(element)).toContain("1 saved total");
  });

  it("adds each typed character to its own box", async () => {
    const element = await renderApp();

    await typeText(element, "Race car!");

    expect(getCharacterBoxes(element)).toHaveLength(9);
    expect(getText(element)).toContain("Looks like a palindrome.");
    expect(getSaveButton(element).disabled).toBe(false);
  });

  it("disables saving when the typed value is not a palindrome", async () => {
    const element = await renderApp();

    await typeText(element, "hello");

    expect(getText(element)).toContain("Not a palindrome yet.");
    expect(getSaveButton(element).disabled).toBe(true);
  });

  it("removes a character when Backspace is pressed", async () => {
    const element = await renderApp();

    await typeText(element, "abc");
    await pressKey(element, "Backspace");

    const typedCharacters = getCharacterBoxes(element).map((box) => box.textContent);
    expect(typedCharacters).toEqual(["a", "b"]);
  });

  it("saves the typed palindrome value", async () => {
    apiMocks.listPalindromes
      .mockResolvedValueOnce({
        items: [],
        page: 1,
        pageSize: 5,
        total: 0,
      })
      .mockResolvedValueOnce({
        items: [
          {
            id: "palindrome-2",
            word: "level",
            createdAt: "2026-06-24T15:00:00.000Z",
          },
        ],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    apiMocks.createPalindrome.mockResolvedValue({
      id: "palindrome-2",
      word: "level",
      createdAt: "2026-06-24T15:00:00.000Z",
    });

    const element = await renderApp();

    await typeText(element, "level");
    getSaveButton(element).click();
    await settle(element);

    expect(apiMocks.createPalindrome).toHaveBeenCalledWith("level");
    expect(apiMocks.listPalindromes).toHaveBeenNthCalledWith(2, 1, 5);
    expect(getText(element)).toContain('Saved "level".');
    expect(getText(element)).toContain("1 saved total");
  });

  it("dismisses API errors", async () => {
    apiMocks.createPalindrome.mockRejectedValue(new Error("Palindrome has already been saved."));

    const element = await renderApp();

    await typeText(element, "level");
    getSaveButton(element).click();
    await settle(element);

    expect(getText(element)).toContain("Palindrome has already been saved.");

    getDismissErrorButton(element).click();
    await settle(element);

    expect(getText(element)).not.toContain("Palindrome has already been saved.");
  });
});

async function renderApp(): Promise<PalindromeApp> {
  const element = document.createElement("palindrome-app") as PalindromeApp;
  document.body.append(element);
  await settle(element);
  return element;
}

async function typeText(element: PalindromeApp, text: string): Promise<void> {
  for (const character of text) {
    await pressKey(element, character);
  }
}

async function pressKey(element: PalindromeApp, key: string): Promise<void> {
  getCharacterInput(element).dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      composed: true,
      key,
    }),
  );

  await settle(element);
}

async function settle(element: PalindromeApp): Promise<void> {
  await element.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await element.updateComplete;
}

function getCharacterInput(element: PalindromeApp): HTMLElement {
  const input = getShadowRoot(element).querySelector<HTMLElement>(".character-input");
  return requireElement(input, "Expected character input to render.");
}

function getCharacterBoxes(element: PalindromeApp): HTMLElement[] {
  return Array.from(getShadowRoot(element).querySelectorAll<HTMLElement>(".character-box"));
}

function getSaveButton(element: PalindromeApp): HTMLButtonElement {
  const button = getShadowRoot(element).querySelector<HTMLButtonElement>("button.primary");
  return requireElement(button, "Expected save button to render.");
}

function getDismissErrorButton(element: PalindromeApp): HTMLButtonElement {
  const button = getShadowRoot(element).querySelector<HTMLButtonElement>(".dismiss-error");
  return requireElement(button, "Expected dismiss error button to render.");
}

function getText(element: PalindromeApp): string {
  return getShadowRoot(element).textContent?.replace(/\s+/g, " ").trim() ?? "";
}

function getShadowRoot(element: PalindromeApp): ShadowRoot {
  return requireElement(element.shadowRoot, "Expected palindrome app to render a shadow root.");
}

function requireElement<T>(value: T | null, message: string): T {
  if (value === null) {
    throw new Error(message);
  }

  return value;
}
