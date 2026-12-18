/**
 * Minimal shim for `next/server` that works in a plain Node.js Jest environment.
 * Only the pieces used by the route handler under test are implemented.
 */

export class NextResponse {
  readonly status: number;
  private readonly _body: unknown;
  readonly headers: Map<string, string>;

  constructor(body: unknown, init?: { status?: number; headers?: Record<string, string> }) {
    this._body = body;
    this.status = init?.status ?? 200;
    this.headers = new Map(Object.entries(init?.headers ?? {}));
  }

  async json(): Promise<unknown> {
    return this._body;
  }

  static json(body: unknown, init?: { status?: number; headers?: Record<string, string> }): NextResponse {
    return new NextResponse(body, init);
  }
}

export class NextRequest {
  readonly method: string;
  readonly headers: Map<string, string>;
  private readonly _body: unknown;
  readonly nextUrl: URL;

  constructor(url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) {
    this.method = init?.method ?? "GET";
    this.headers = new Map(Object.entries(init?.headers ?? {}));
    this._body = init?.body ? JSON.parse(init.body) : undefined;
    this.nextUrl = new URL(url);
  }

  async json(): Promise<unknown> {
    return this._body;
  }
}
