import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import type { Palindrome } from "./api.js";
import { createPalindrome, listPalindromes } from "./api.js";

const PAGE_SIZE = 5;

@customElement("palindrome-app")
export class PalindromeApp extends LitElement {
  @state()
  private word = "";

  @state()
  private palindromes: Palindrome[] = [];

  @state()
  private page = 1;

  @state()
  private total = 0;

  @state()
  private loading = true;

  @state()
  private saving = false;

  @state()
  private message = "";

  @state()
  private error = "";

  connectedCallback(): void {
    super.connectedCallback();
    void this.loadPalindromes();
  }

  private get isPalindrome(): boolean {
    const normalized = normalizeForPalindrome(this.word);
    return normalized.length > 0 && normalized === [...normalized].reverse().join("");
  }

  private get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / PAGE_SIZE));
  }

  private get feedbackText(): string {
    if (this.word.length === 0) {
      return "Enter a word or phrase to begin.";
    }

    if (this.isPalindrome) {
      return "Looks like a palindrome.";
    }

    return "Not a palindrome yet.";
  }

  private async loadPalindromes(): Promise<void> {
    this.loading = true;
    this.error = "";

    try {
      const result = await listPalindromes(this.page, PAGE_SIZE);
      this.palindromes = result.items;
      this.total = result.total;
    } catch (error) {
      this.error = getErrorMessage(error);
    } finally {
      this.loading = false;
    }
  }

  private handleKeydown(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      this.word = this.word.slice(0, -1);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      this.word = "";
      return;
    }

    if (event.key.length === 1) {
      event.preventDefault();
      this.word += event.key;
    }
  }

  private handlePaste(event: ClipboardEvent): void {
    const pastedText = event.clipboardData?.getData("text") ?? "";

    if (pastedText.length > 0) {
      event.preventDefault();
      this.word += pastedText;
    }
  }

  private async savePalindrome(): Promise<void> {
    if (!this.isPalindrome || this.saving) {
      return;
    }

    this.saving = true;
    this.error = "";
    this.message = "";

    try {
      const created = await createPalindrome(this.word);
      this.message = `Saved "${created.word}".`;
      this.word = "";
      this.page = 1;
      await this.loadPalindromes();
    } catch (error) {
      this.error = getErrorMessage(error);
    } finally {
      this.saving = false;
    }
  }

  private async goToPage(page: number): Promise<void> {
    this.page = Math.min(Math.max(page, 1), this.totalPages);
    await this.loadPalindromes();
  }

  private clearError(): void {
    this.error = "";
  }

  render(): TemplateResult {
    return html`
      <main>
        <section class="hero">
          <p class="eyebrow">Interview Take-Home</p>
          <h1>Palindrome Checker</h1>
          <p class="intro">
            Type a word or phrase to see whether it reads the same backward and forward.
            Each character appears in its own box as you type.
          </p>
        </section>

        <section class="card checker" aria-labelledby="checker-title">
          <div>
            <h2 id="checker-title">Try a palindrome</h2>
            <p class="hint">Type a word or phrase below. Use Backspace to edit.</p>
          </div>

          ${this.renderCharacterInput()}

          <div class=${this.isPalindrome ? "feedback valid" : "feedback invalid"}>
            ${this.feedbackText}
          </div>

          <button
            class="primary"
            ?disabled=${!this.isPalindrome || this.saving}
            @click=${this.savePalindrome}
          >
            ${this.saving ? "Saving..." : "Save palindrome"}
          </button>

          ${this.message ? html`<p class="message success">${this.message}</p>` : nothing}
          ${this.renderError()}
        </section>

        <section class="card list" aria-labelledby="saved-title">
          <div class="list-header">
            <div>
              <h2 id="saved-title">Saved palindromes</h2>
              <p class="hint">${this.total} saved total</p>
            </div>
            <div class="page-count">Page ${this.page} of ${this.totalPages}</div>
          </div>

          ${this.renderList()}

          <div class="pagination">
            <button ?disabled=${this.page <= 1 || this.loading} @click=${() => this.goToPage(this.page - 1)}>
              Previous
            </button>
            <button
              ?disabled=${this.page >= this.totalPages || this.loading}
              @click=${() => this.goToPage(this.page + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </main>
    `;
  }

  private renderCharacterInput(): TemplateResult {
    return html`
      <div
        class="character-input"
        role="textbox"
        tabindex="0"
        aria-label="Word or phrase"
        aria-description="Each typed character is displayed in its own box."
        @keydown=${this.handleKeydown}
        @paste=${this.handlePaste}
      >
        ${this.renderCharacterInputContent()}
      </div>
    `;
  }

  private renderCharacterInputContent(): TemplateResult | TemplateResult[] {
    if (this.word.length === 0) {
      return html`<span class="placeholder">Start typing</span>`;
    }

    return this.word.split("").map((character) => this.renderCharacterBox(character));
  }

  private renderCharacterBox(character: string): TemplateResult {
    const label = character === " " ? "space" : character;
    const visibleCharacter = character === " " ? "\u00A0" : character;

    return html`<span class="character-box" aria-label=${label}>${visibleCharacter}</span>`;
  }

  private renderError(): TemplateResult | typeof nothing {
    if (!this.error) {
      return nothing;
    }

    return html`
      <div class="message error" role="alert">
        <span>${this.error}</span>
        <button class="dismiss-error" aria-label="Dismiss error" @click=${this.clearError}>×</button>
      </div>
    `;
  }

  private renderList(): TemplateResult {
    if (this.loading) {
      return html`<p class="empty">Loading saved palindromes...</p>`;
    }

    if (this.palindromes.length === 0) {
      return html`<p class="empty">No palindromes saved yet.</p>`;
    }

    return html`
      <ul>
        ${this.palindromes.map(
          (palindrome) => html`
            <li>
              <span>${palindrome.word}</span>
              <time datetime=${palindrome.createdAt}>${formatDate(palindrome.createdAt)}</time>
            </li>
          `,
        )}
      </ul>
    `;
  }

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      color: #172033;
      background:
        radial-gradient(circle at top left, rgba(111, 90, 255, 0.22), transparent 32rem),
        linear-gradient(135deg, #f8fbff 0%, #eef2ff 100%);
      font-family:
        Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    main {
      width: min(960px, calc(100% - 32px));
      margin: 0 auto;
      padding: 56px 0;
    }

    .hero {
      margin-bottom: 24px;
      text-align: center;
    }

    .eyebrow {
      margin: 0 0 8px;
      color: #5a49d6;
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    h1,
    h2,
    p {
      margin-top: 0;
    }

    h1 {
      margin-bottom: 12px;
      font-size: clamp(2.25rem, 5vw, 4rem);
      line-height: 1;
    }

    h2 {
      margin-bottom: 6px;
      font-size: 1.25rem;
    }

    .intro {
      max-width: 640px;
      margin: 0 auto;
      color: #526078;
      font-size: 1.05rem;
      line-height: 1.6;
    }

    .card {
      border: 1px solid rgba(92, 108, 140, 0.18);
      border-radius: 24px;
      padding: 24px;
      background: rgba(255, 255, 255, 0.82);
      box-shadow: 0 24px 80px rgba(31, 41, 55, 0.12);
      backdrop-filter: blur(16px);
    }

    .checker {
      display: grid;
      gap: 16px;
      margin-bottom: 24px;
    }

    .hint {
      margin-bottom: 0;
      color: #667085;
      font-size: 0.94rem;
    }

    .character-input {
      display: flex;
      min-height: 72px;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      border: 2px solid transparent;
      border-radius: 18px;
      padding: 14px;
      background: #f6f7fb;
      outline: none;
      cursor: text;
      transition:
        border-color 160ms ease,
        background 160ms ease;
    }

    .character-input:focus {
      border-color: #6f5aff;
      background: #fff;
    }

    .placeholder {
      color: #98a2b3;
    }

    .character-box {
      display: inline-grid;
      min-width: 32px;
      height: 42px;
      place-items: center;
      border: 1px solid #c8d0e0;
      border-radius: 12px;
      background: #fff;
      font-size: 1.2rem;
      font-weight: 800;
      box-shadow: inset 0 -2px 0 rgba(92, 108, 140, 0.12);
    }

    .character-box.next {
      border-style: dashed;
      color: #98a2b3;
      font-weight: 700;
    }

    .feedback {
      border-radius: 14px;
      padding: 12px 14px;
      font-weight: 700;
    }

    .feedback.valid {
      color: #067647;
      background: #ecfdf3;
    }

    .feedback.invalid {
      color: #9a3412;
      background: #fff7ed;
    }

    button {
      border: 0;
      border-radius: 999px;
      padding: 12px 18px;
      color: #263247;
      background: #e5e7ef;
      font: inherit;
      font-weight: 800;
      cursor: pointer;
    }

    button.primary {
      color: #fff;
      background: #5a49d6;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    .message {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin: 0;
      border-radius: 14px;
      padding: 12px 14px;
      font-weight: 700;
    }

    .message.success {
      color: #067647;
      background: #ecfdf3;
    }

    .message.error {
      color: #b42318;
      background: #fef3f2;
    }

    .dismiss-error {
      display: inline-grid;
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      place-items: center;
      padding: 0;
      color: #b42318;
      background: rgba(180, 35, 24, 0.1);
      font-size: 1.1rem;
      line-height: 1;
    }

    .list-header,
    .pagination,
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .page-count {
      border-radius: 999px;
      padding: 8px 12px;
      color: #5a49d6;
      background: #efedff;
      font-weight: 800;
    }

    ul {
      display: grid;
      gap: 10px;
      margin: 20px 0;
      padding: 0;
      list-style: none;
    }

    li {
      border: 1px solid #e4e7ec;
      border-radius: 16px;
      padding: 14px 16px;
      background: #fff;
    }

    li span {
      font-size: 1.05rem;
      font-weight: 800;
    }

    time,
    .empty {
      color: #667085;
    }

    .empty {
      margin: 20px 0;
    }

    .pagination {
      justify-content: flex-end;
    }

    @media (max-width: 640px) {
      main {
        width: min(100% - 20px, 960px);
        padding: 32px 0;
      }

      .card {
        padding: 18px;
      }

      .list-header,
      li {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function normalizeForPalindrome(input: string): string {
  return input.toLowerCase().match(/[\p{Letter}\p{Number}]/gu)?.join("") ?? "";
}
