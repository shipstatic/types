import { describe, expect, it } from 'vitest';
import {
  assertShipJsonSyntax,
  ErrorType,
  isShipError,
  SHIP_JSON_SYNTAX_REFUSAL,
  ShipError,
} from '../src/index';

describe('ShipError construction', () => {
  it('direct constructor sets type, message, status, details and is an Error/ShipError', () => {
    const err = new ShipError(ErrorType.Business, 'Test message', 400, { hint: 'x' });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ShipError);
    expect(err.name).toBe('ShipError');
    expect(err.message).toBe('Test message');
    expect(err.type).toBe(ErrorType.Business);
    expect(err.status).toBe(400);
    expect(err.details).toEqual({ hint: 'x' });
  });
});

// Factory tests follow ErrorType enum order. One `it` per factory, asserting
// type, message, status, and (where applicable) details. The principled
// shape variations are documented in JSDoc on each factory.
describe('ShipError factories', () => {
  it('validation → type=Validation, status=400, preserves details', () => {
    const err = ShipError.validation('Validation failed', { field: 'test' });
    expect(err.type).toBe(ErrorType.Validation);
    expect(err.message).toBe('Validation failed');
    expect(err.status).toBe(400);
    expect(err.details).toEqual({ field: 'test' });
  });

  it('notFound → type=NotFound, status=404, message composed from (resource, id?)', () => {
    expect(ShipError.notFound('Domain').message).toBe('Domain not found');
    const err = ShipError.notFound('Domain', 'foo.com');
    expect(err.type).toBe(ErrorType.NotFound);
    expect(err.message).toBe('Domain foo.com not found');
    expect(err.status).toBe(404);
  });

  it('forbidden → type=Forbidden, status=403, preserves details', () => {
    const err = ShipError.forbidden('Account terminated', { reason: 'plan_expired' });
    expect(err.type).toBe(ErrorType.Forbidden);
    expect(err.message).toBe('Account terminated');
    expect(err.status).toBe(403);
    expect(err.isClientError()).toBe(true);
    expect((err.details as { reason?: string } | undefined)?.reason).toBe('plan_expired');
  });

  it('rateLimit → type=RateLimit, status=429, default message', () => {
    expect(ShipError.rateLimit().message).toBe('Too many requests');
    const err = ShipError.rateLimit('Slow down', { retryAfter: 60 });
    expect(err.type).toBe(ErrorType.RateLimit);
    expect(err.message).toBe('Slow down');
    expect(err.status).toBe(429);
    expect((err.details as { retryAfter?: number } | undefined)?.retryAfter).toBe(60);
  });

  it('authentication → type=Authentication, status=401, default message', () => {
    expect(ShipError.authentication().message).toBe('Authentication required');
    const err = ShipError.authentication('Token expired', { hint: 'reauth' });
    expect(err.type).toBe(ErrorType.Authentication);
    expect(err.message).toBe('Token expired');
    expect(err.status).toBe(401);
    expect(err.isAuthError()).toBe(true);
  });

  it('business → type=Business, status defaults to 400, custom status accepted', () => {
    expect(ShipError.business('default').status).toBe(400);
    const err = ShipError.business('Business rule violated', 422);
    expect(err.type).toBe(ErrorType.Business);
    expect(err.message).toBe('Business rule violated');
    expect(err.status).toBe(422);
  });

  it('api → type=Api, status defaults to 500, custom status accepted', () => {
    expect(ShipError.api('default').status).toBe(500);
    const err = ShipError.api('API issue', 503);
    expect(err.type).toBe(ErrorType.Api);
    expect(err.message).toBe('API issue');
    expect(err.status).toBe(503);
  });

  it('maintenance → type=Maintenance, status fixed at 503, preserves details', () => {
    // The first factory with a FIXED status rather than a defaulted one: a
    // maintenance refusal is 503 or it is not this error.
    const err = ShipError.maintenance('Back at 14:30 UTC.', { window: 'db-migration' });
    expect(err.type).toBe(ErrorType.Maintenance);
    expect(err.message).toBe('Back at 14:30 UTC.');
    expect(err.status).toBe(503);
    expect(err.details).toEqual({ window: 'db-migration' });
  });

  it('build → type=Build, status fixed at 422, the log rides in details', () => {
    // The second fixed-status factory, on Maintenance's reasoning: a build
    // verdict is 422 or it is not this error. The sentence is the builder's
    // and the log is the evidence; neither is optional.
    const err = ShipError.build('package.json has no build script.', {
      log: '[build] Installing dependencies with npm...',
    });
    expect(err.type).toBe(ErrorType.Build);
    expect(err.message).toBe('package.json has no build script.');
    expect(err.status).toBe(422);
    expect(err.details).toEqual({ log: '[build] Installing dependencies with npm...' });
  });

  it('network → type=Network, no status, and the cause on error.cause', () => {
    const cause = new Error('Network down');
    const err = ShipError.network('Connection failed', undefined, { cause });
    expect(err.type).toBe(ErrorType.Network);
    expect(err.message).toBe('Connection failed');
    expect(err.status).toBeUndefined();
    expect(err.isNetworkError()).toBe(true);
    expect(err.cause).toBe(cause);
    expect(err.details).toBeUndefined();
  });

  it('timeout → type=Timeout, no status, and inside the network category', () => {
    const cause = new Error('The operation was aborted due to timeout');
    const err = ShipError.timeout('Deploy timed out', undefined, { cause });
    expect(err.type).toBe(ErrorType.Timeout);
    expect(err.message).toBe('Deploy timed out');
    expect(err.status).toBeUndefined();
    // Distinct type, shared category — the two halves of the decision.
    expect(err.isNetworkError()).toBe(true);
    expect(err.cause).toBe(cause);
    expect(err.details).toBeUndefined();
  });

  it('cancelled → type=Cancelled with no status', () => {
    const err = ShipError.cancelled('Operation was cancelled');
    expect(err.type).toBe(ErrorType.Cancelled);
    expect(err.message).toBe('Operation was cancelled');
    expect(err.status).toBeUndefined();
  });

  it('file → type=File, no status, filePath stored in details', () => {
    const err = ShipError.file('File not found', { filePath: '/path/to/file' });
    expect(err.type).toBe(ErrorType.File);
    expect(err.message).toBe('File not found');
    expect(err.status).toBeUndefined();
    expect((err.details as { filePath?: string } | undefined)?.filePath).toBe('/path/to/file');
  });

  it('config → type=Config with no status', () => {
    const err = ShipError.config('Config is bad');
    expect(err.type).toBe(ErrorType.Config);
    expect(err.message).toBe('Config is bad');
    expect(err.status).toBeUndefined();
  });
});

describe('semantic categories', () => {
  /**
   * The classification law consumers depend on: an error is auth, network,
   * client, or a server fault — and only the last renders as a generic
   * "something broke on our side". Anything client-attributable must be
   * recognised as such, or the platform takes the blame for a caller's
   * mistake and buries the server's own message.
   */
  it('classifies every client-attributable factory, by type or by status', () => {
    const clientAttributable = [
      ShipError.validation('v'),
      ShipError.notFound('Resource'),
      ShipError.forbidden('f'),
      ShipError.rateLimit(),
      ShipError.authentication(),
      ShipError.business('b'),
      ShipError.build('b', { log: '' }),
      ShipError.config('c'),
      ShipError.file('f'),
    ];

    for (const err of clientAttributable) {
      expect(
        err.isAuthError() || err.isClientError(),
        `${err.type} would render as a server fault`,
      ).toBe(true);
    }
  });

  it('recognises a 4xx even when the type is the status-derived fallback', () => {
    // `fromHttpResponse` trusts `body.error` only when it names a
    // server-producible type. A non-OK response without one — a CDN 404, an
    // intermediary, a misrouted request — arrives as `Api` at a 4xx status,
    // a server-fault TYPE carrying a client STATUS.
    expect(new ShipError(ErrorType.Api, 'Domain not found', 404).isClientError()).toBe(true);
    expect(new ShipError(ErrorType.Api, 'Already exists', 409).isClientError()).toBe(true);
  });

  it('keeps notFound and rateLimit client-attributable by type', () => {
    expect(ShipError.notFound('Deployment', 'abc').isClientError()).toBe(true);
    expect(ShipError.rateLimit().isClientError()).toBe(true);
  });

  it('classifies statusless local faults by type, since there is no status to read', () => {
    // Raised by the SDK before any response exists — the second arm cannot
    // help, so the type set must carry them.
    expect(ShipError.config('bad ship.json').status).toBeUndefined();
    expect(ShipError.config('bad ship.json').isClientError()).toBe(true);
    expect(ShipError.file('unreadable').isClientError()).toBe(true);
  });

  it('leaves genuine server faults uncategorised, so they render generically', () => {
    for (const err of [ShipError.api('boom'), ShipError.api('down', 503)]) {
      expect(err.isClientError()).toBe(false);
      expect(err.isAuthError()).toBe(false);
      expect(err.isNetworkError()).toBe(false);
    }
  });

  it("classifies a build verdict as the client's, by type and by status alike", () => {
    // Both arms hold it: the type is in the client set, and 422 is a 4xx.
    // Either alone would do; both is what keeps a consumer that reads only
    // one axis (the SDK's retry predicate reads status, the CLI's message
    // chain reads the category) from ever calling this a server fault.
    const err = ShipError.build('The build script failed.', { log: 'error TS5083' });
    expect(err.isClientError()).toBe(true);
    expect(err.isAuthError()).toBe(false);
    expect(err.isNetworkError()).toBe(false);
  });

  it("leaves maintenance uncategorised — it is a state, not anyone's fault", () => {
    // Not client (the caller did nothing wrong), not auth, not network. It
    // renders through the generic arm on purpose, where every surface shows
    // the operator's own sentence verbatim.
    const err = ShipError.maintenance('Back shortly.');
    expect(err.isClientError()).toBe(false);
    expect(err.isAuthError()).toBe(false);
    expect(err.isNetworkError()).toBe(false);
  });

  it('treats network as its own category, not a client fault', () => {
    const net = ShipError.network('offline');
    expect(net.isNetworkError()).toBe(true);
    expect(net.isClientError()).toBe(false);
  });
});

/**
 * Build a `Response` carrying a JSON body and a given HTTP status.
 * Helper keeps individual tests focused on the assertion, not the plumbing.
 */
function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('ShipError.toResponse()', () => {
  describe('wire format serialization', () => {
    it('serializes type, message, status, details to ErrorResponse shape', () => {
      const original = ShipError.validation('Invalid input', { field: 'email' });
      const response = original.toResponse();
      expect(response.error).toBe(ErrorType.Validation);
      expect(response.message).toBe('Invalid input');
      expect(response.status).toBe(400);
      expect(response.details).toEqual({ field: 'email' });
    });

    it('carries no cause, and no disk path from one', () => {
      // Node's errno error for a file it could not open: its own fields hold
      // the path on disk. On `details` it would reach the wire and the CLI's
      // `--json`; on `error.cause` no serializer reaches it.
      const errno = Object.assign(
        new Error("EACCES: permission denied, open '/Users/someone/site/a.txt'"),
        { code: 'EACCES', errno: -13, syscall: 'open', path: '/Users/someone/site/a.txt' },
      );
      const unreadable = Object.assign(new Error('The blob could not be read'), {
        name: 'NotReadableError',
        cause: errno,
      });
      for (const err of [
        ShipError.file('We couldn\'t read "a.txt".', { filePath: 'a.txt' }, { cause: errno }),
        ShipError.network('Deploy failed: fetch failed', undefined, { cause: errno }),
        ShipError.timeout('Deploy timed out', undefined, { cause: errno }),
        ShipError.fromFetchError(new TypeError('fetch failed', { cause: unreadable }), 'Deploy'),
        ShipError.fromFetchError(new TypeError('fetch failed', { cause: errno }), 'Deploy'),
      ]) {
        expect(err.cause, err.message).toBeDefined();
        const wire = JSON.stringify(err.toResponse());
        expect(wire, err.message).not.toContain('cause');
        expect(wire, err.message).not.toContain('/Users/someone');
        expect(wire, err.message).not.toContain('EACCES');
      }
    });
  });

  // `internal` is the reserved word for the server's own diagnostics (see
  // JSDoc on ShipError.authentication and the subsection in CLAUDE.md): a tag
  // like `{ internal: 'jwt_missing_subject' }` records which check failed.
  // toResponse() never serializes the key, and an Authentication error
  // carrying it serializes no details at all, so the wire response is a clean
  // "Authentication failed".
  describe('internal: the reserved word no wire carries', () => {
    it('strips details from Authentication errors when details.internal is set', () => {
      const err = ShipError.authentication('Authentication failed', {
        internal: 'jwt_missing_subject',
      });
      const wire = err.toResponse();
      expect(wire.details).toBeUndefined();
      expect(wire.message).toBe('Authentication failed');
      expect(wire.error).toBe(ErrorType.Authentication);
    });

    it('preserves details on Authentication errors when details.internal is absent', () => {
      const err = ShipError.authentication('Token expired', { hint: 'reauth' });
      expect(err.toResponse().details).toEqual({ hint: 'reauth' });
    });

    it('drops internal from every other error and keeps the other keys', () => {
      const err = ShipError.forbidden('Not allowed', {
        internal: 'owner_required',
        account: 'paused',
      });
      expect(err.toResponse().details).toEqual({ account: 'paused' });
      // The error itself keeps the tag for the server's logs and tests.
      expect(err.details).toEqual({ internal: 'owner_required', account: 'paused' });
    });

    it('serializes no details when internal was the only key', () => {
      const err = ShipError.api('An unexpected error occurred', 500, {
        internal: 'stripe_refused',
      });
      expect(err.toResponse().details).toBeUndefined();
      expect('details' in JSON.parse(JSON.stringify(err.toResponse()))).toBe(false);
    });

    it('leaves details that are not an object as they are', () => {
      expect(ShipError.validation('bad input', ['a', 'b']).toResponse().details).toEqual([
        'a',
        'b',
      ]);
      expect(ShipError.validation('bad input', 'internal').toResponse().details).toBe('internal');
    });

    it('handles Authentication errors with no details at all', () => {
      const err = ShipError.authentication('Authentication required');
      expect(err.toResponse().details).toBeUndefined();
    });
  });
});

describe('ShipError.fromHttpResponse', () => {
  describe('error type derivation by status', () => {
    it('maps 401 → ErrorType.Authentication', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'nope' }, 401));
      expect(err.type).toBe(ErrorType.Authentication);
      expect(err.status).toBe(401);
    });

    it('maps 403 → ErrorType.Forbidden', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'no' }, 403));
      expect(err.type).toBe(ErrorType.Forbidden);
      expect(err.status).toBe(403);
    });

    it('maps 429 → ErrorType.RateLimit', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'slow down' }, 429));
      expect(err.type).toBe(ErrorType.RateLimit);
      expect(err.status).toBe(429);
    });

    it('maps 400 → ErrorType.Api (everything non-special)', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'bad input' }, 400));
      expect(err.type).toBe(ErrorType.Api);
      expect(err.status).toBe(400);
    });

    it('maps 404 → ErrorType.Api', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({}, 404));
      expect(err.type).toBe(ErrorType.Api);
      expect(err.status).toBe(404);
    });

    it('maps 500 → ErrorType.Api', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'server boom' }, 500));
      expect(err.type).toBe(ErrorType.Api);
      expect(err.status).toBe(500);
    });

    it('returns a real ShipError instance (passes isShipError guard)', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({}, 500));
      expect(err).toBeInstanceOf(ShipError);
      expect(isShipError(err)).toBe(true);
    });
  });

  describe('Retry-After header lifting', () => {
    const withRetryAfter = (body: unknown, status: number, retryAfter: string): Response =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json', 'retry-after': retryAfter },
      });

    it('lifts a seconds-form Retry-After into details', async () => {
      const err = await ShipError.fromHttpResponse(
        withRetryAfter(
          { error: 'rate_limit_exceeded', message: 'slow down', status: 429 },
          429,
          '60',
        ),
      );
      expect(err.type).toBe(ErrorType.RateLimit);
      expect((err.details as { retryAfter?: number }).retryAfter).toBe(60);
    });

    it('lifts Retry-After on a maintenance 503, so a client backs off from the typed error alone', async () => {
      const err = await ShipError.fromHttpResponse(
        withRetryAfter(
          { error: ErrorType.Maintenance, message: 'Back shortly.', status: 503 },
          503,
          '60',
        ),
      );
      expect(err.type).toBe(ErrorType.Maintenance);
      expect((err.details as { retryAfter?: number }).retryAfter).toBe(60);
    });

    it('parses an HTTP-date Retry-After into seconds', async () => {
      const inThirty = new Date(Date.now() + 30_000).toUTCString();
      const err = await ShipError.fromHttpResponse(withRetryAfter({}, 503, inThirty));
      const retryAfter = (err.details as { retryAfter?: number }).retryAfter;
      expect(retryAfter).toBeGreaterThanOrEqual(28);
      expect(retryAfter).toBeLessThanOrEqual(31);
    });

    it('preserves body details and merges beside them', async () => {
      const err = await ShipError.fromHttpResponse(
        withRetryAfter(
          { message: 'slow down', details: { resetAt: '2026-01-01T00:00:00Z' } },
          429,
          '60',
        ),
      );
      expect(err.details).toEqual({ resetAt: '2026-01-01T00:00:00Z', retryAfter: 60 });
    });

    it('never overwrites a body-carried retryAfter', async () => {
      const err = await ShipError.fromHttpResponse(
        withRetryAfter({ message: 'slow down', details: { retryAfter: 5 } }, 429, '60'),
      );
      expect((err.details as { retryAfter?: number }).retryAfter).toBe(5);
    });

    it('leaves details untouched when the header is absent', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'slow down' }, 429));
      expect(err.details).toBeUndefined();
    });

    it('ignores an unparseable header value', async () => {
      const err = await ShipError.fromHttpResponse(withRetryAfter({}, 429, 'soonish'));
      expect(err.details).toBeUndefined();
    });
  });

  describe('body.error wire round-trip (trusts known ErrorType strings)', () => {
    it('preserves Validation type when body.error is "validation_failed" (status 400)', async () => {
      // Server-thrown ShipError.validation(...) round-trips back as Validation,
      // not as the generic Api type that pure status-derivation would produce.
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.Validation, message: 'Email required', status: 400 }, 400),
      );
      expect(err.type).toBe(ErrorType.Validation);
      expect(err.isClientError()).toBe(true);
    });

    it('preserves NotFound type when body.error is "not_found" (status 404)', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          { error: ErrorType.NotFound, message: 'Domain foo.com not found', status: 404 },
          404,
        ),
      );
      expect(err.type).toBe(ErrorType.NotFound);
    });

    it('preserves Maintenance type when body.error is "maintenance" (status 503)', async () => {
      // The type IS the point. Without it a closed platform arrives as `Api`
      // — literally "internal_server_error" — and every consumer says
      // "something broke" about a state the operator chose deliberately.
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          { error: ErrorType.Maintenance, message: 'Back at 14:30 UTC.', status: 503 },
          503,
        ),
      );
      expect(err.type).toBe(ErrorType.Maintenance);
      expect(err.status).toBe(503);
      expect(err.isClientError()).toBe(false);
    });

    it('preserves Build type and its log when body.error is "build_failed" (status 422)', async () => {
      // The type is what lets a surface show the log as a block; the details
      // are the log. Without the round-trip a verdict would arrive as a
      // status-derived `Api` at 422, and the evidence would be an untyped blob.
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          {
            error: ErrorType.Build,
            message: 'The build script failed.',
            status: 422,
            details: { log: 'error TS5083: Cannot read file tsconfig.json' },
          },
          422,
        ),
      );
      expect(err.type).toBe(ErrorType.Build);
      expect(err.status).toBe(422);
      expect(err.isClientError()).toBe(true);
      expect((err.details as { log?: string } | undefined)?.log).toBe(
        'error TS5083: Cannot read file tsconfig.json',
      );
    });

    it('falls back to status-derived type when body.error is unknown', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: 'totally_made_up_type', message: 'nope' }, 401),
      );
      expect(err.type).toBe(ErrorType.Authentication);
    });

    it('falls back to status-derived type when body.error is missing', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'nope' }, 429));
      expect(err.type).toBe(ErrorType.RateLimit);
    });

    it('trusts body.error even when it disagrees with status (wire is authoritative)', async () => {
      // A 500 carrying a Business error body — server's intent wins. This
      // edge case shouldn't happen in practice (API serializes status from
      // ShipError.status), but if it does, the wire is the source of truth.
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.Business, message: 'Plan limit', status: 500 }, 500),
      );
      expect(err.type).toBe(ErrorType.Business);
      expect(err.status).toBe(500);
    });

    it('does NOT trust body.error when it claims a client-only type (Network)', async () => {
      // Network errors originate on the client (fetch failure). A server
      // sending `error: "network_error"` is misbehaving — we ignore body.error
      // and fall back to status-derived to avoid mistyping a server problem
      // as an offline situation in the UI.
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.Network, message: 'misbehaving server', status: 500 }, 500),
      );
      expect(err.type).toBe(ErrorType.Api);
      expect(err.isNetworkError()).toBe(false);
    });

    it('does NOT trust body.error when it claims a client-only type (Timeout)', async () => {
      // A deadline is measured by the caller's own clock. A server claiming
      // one would be reporting on a request it demonstrably answered.
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.Timeout, message: 'misbehaving server', status: 504 }, 504),
      );
      expect(err.type).toBe(ErrorType.Api);
      expect(err.isNetworkError()).toBe(false);
    });

    it('does NOT trust body.error when it claims a client-only type (Cancelled)', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          { error: ErrorType.Cancelled, message: 'misbehaving server', status: 401 },
          401,
        ),
      );
      // Falls back to status-derived: 401 → Authentication
      expect(err.type).toBe(ErrorType.Authentication);
    });

    it('does NOT trust body.error when it claims a client-only type (File)', async () => {
      // File errors originate on the SDK during local file processing — never
      // produced server-side. A misbehaving body claim is ignored.
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.File, message: 'misbehaving server', status: 500 }, 500),
      );
      expect(err.type).toBe(ErrorType.Api);
    });

    it('does NOT trust body.error when it claims a client-only type (Config)', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: ErrorType.Config, message: 'misbehaving server', status: 400 }, 400),
      );
      expect(err.type).toBe(ErrorType.Api);
    });

    it('preserves Forbidden type when body.error is "forbidden" (status 403)', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          { error: ErrorType.Forbidden, message: 'Account terminated', status: 403 },
          403,
        ),
      );
      expect(err.type).toBe(ErrorType.Forbidden);
      expect(err.status).toBe(403);
      expect(err.isClientError()).toBe(true);
    });

    it('maps status 403 to Forbidden when body has no error type', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({}, 403));
      expect(err.type).toBe(ErrorType.Forbidden);
      expect(err.status).toBe(403);
    });
  });

  describe('message resolution', () => {
    it('prefers body.message over body.error', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ message: 'human readable', error: 'machine_readable' }, 400),
      );
      expect(err.message).toBe('human readable');
    });

    it('falls back to body.error when message is missing', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ error: 'machine_readable' }, 400),
      );
      expect(err.message).toBe('machine_readable');
    });

    it('composes operationName-derived fallback when body has nothing', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({}, 500), 'Get account');
      expect(err.message).toBe('Get account failed with status 500');
    });

    it('defaults operationName to "Request" when omitted', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({}, 503));
      expect(err.message).toBe('Request failed with status 503');
    });

    it('uses non-JSON response text as message', async () => {
      const res = new Response('Internal Server Error', {
        status: 500,
        headers: { 'content-type': 'text/plain' },
      });
      const err = await ShipError.fromHttpResponse(res);
      expect(err.message).toBe('Internal Server Error');
    });

    // A non-JSON body is a foreign responder's — never this platform's, which
    // always emits ErrorResponse JSON. These four pin the line between "a
    // message worth quoting" and "a document that must not become one": a
    // misconfigured apiUrl once put 2,059 characters of a proxy's HTML error
    // page into `message`, and every surface printed all of it.
    it('does NOT adopt an HTML error page as the message', async () => {
      const page = `<!DOCTYPE html><html><head><title>404</title></head><body>${'x'.repeat(2000)}</body></html>`;
      const res = new Response(page, {
        status: 404,
        headers: { 'content-type': 'text/html' },
      });
      const err = await ShipError.fromHttpResponse(res, 'Get deployment');
      expect(err.message).toBe('Get deployment failed with status 404');
    });

    it('does NOT adopt markup even when the content-type claims text/plain', async () => {
      // The predicate reads the body, not the header — an intermediary that
      // mislabels its own HTML must not slip through.
      const res = new Response('<html><body>nope</body></html>', {
        status: 502,
        headers: { 'content-type': 'text/plain' },
      });
      const err = await ShipError.fromHttpResponse(res, 'Ping');
      expect(err.message).toBe('Ping failed with status 502');
    });

    it('does NOT adopt an over-long plain-text body as the message', async () => {
      const res = new Response('x'.repeat(201), {
        status: 500,
        headers: { 'content-type': 'text/plain' },
      });
      const err = await ShipError.fromHttpResponse(res, 'Ping');
      expect(err.message).toBe('Ping failed with status 500');
    });

    it("keeps a CDN's short plain-text message — the case worth quoting", async () => {
      const res = new Response('  error code: 1015  ', {
        status: 429,
        headers: { 'content-type': 'text/plain' },
      });
      const err = await ShipError.fromHttpResponse(res);
      expect(err.message).toBe('error code: 1015');
    });

    it('composes operationName-derived fallback when body is empty (no content-type)', async () => {
      const res = new Response(null, { status: 500 });
      const err = await ShipError.fromHttpResponse(res, 'Ping');
      expect(err.message).toBe('Ping failed with status 500');
    });

    it('tolerates malformed JSON body and composes operationName-derived fallback', async () => {
      const res = new Response('{ not valid json', {
        status: 500,
        headers: { 'content-type': 'application/json' },
      });
      const err = await ShipError.fromHttpResponse(res, 'Ping');
      expect(err.message).toBe('Ping failed with status 500');
    });

    it('ignores non-string message field', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse({ message: 123, error: 'fallback' }, 400),
      );
      expect(err.message).toBe('fallback');
    });
  });

  describe('details preservation', () => {
    it('preserves body.details when present', async () => {
      const err = await ShipError.fromHttpResponse(
        jsonResponse(
          {
            message: 'Validation failed',
            error: 'validation_failed',
            details: { field: 'email', reason: 'invalid' },
          },
          400,
        ),
      );
      expect(err.details).toEqual({ field: 'email', reason: 'invalid' });
    });

    it('leaves details undefined when body has none', async () => {
      const err = await ShipError.fromHttpResponse(jsonResponse({ message: 'nope' }, 400));
      expect(err.details).toBeUndefined();
    });
  });

  describe('content-type handling', () => {
    it('treats application/json with charset suffix as JSON', async () => {
      const res = new Response(JSON.stringify({ message: 'bad' }), {
        status: 400,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
      const err = await ShipError.fromHttpResponse(res);
      expect(err.message).toBe('bad');
    });

    it('treats missing content-type as non-JSON (uses text body)', async () => {
      const res = new Response('plain message', { status: 500 });
      const err = await ShipError.fromHttpResponse(res);
      expect(err.message).toBe('plain message');
    });
  });
});

describe('ShipError.fromFetchError', () => {
  it('passes through an existing ShipError unchanged (preserves caller intent)', () => {
    const original = ShipError.validation('Email required');
    const result = ShipError.fromFetchError(original, 'Get account');
    expect(result).toBe(original);
  });

  it('maps AbortError to ShipError.cancelled with operation prefix', () => {
    const abort = new Error('The operation was aborted');
    abort.name = 'AbortError';
    const err = ShipError.fromFetchError(abort, 'Get account');
    expect(err.type).toBe(ErrorType.Cancelled);
    expect(err.message).toBe('Get account was cancelled');
  });

  it('maps fetch TypeError to ShipError.network with operation prefix and cause', () => {
    const networkErr = new TypeError('fetch failed');
    const err = ShipError.fromFetchError(networkErr, 'Ping');
    expect(err.type).toBe(ErrorType.Network);
    expect(err.message).toBe('Ping failed: fetch failed');
    expect(err.isNetworkError()).toBe(true);
    expect(err.cause).toBe(networkErr);
    expect(err.details).toBeUndefined();
  });

  it('maps any other Error to ErrorType.Api with operation prefix (no HTTP status)', () => {
    const generic = new Error('Something exploded');
    const err = ShipError.fromFetchError(generic, 'List domains');
    expect(err.type).toBe(ErrorType.Api);
    expect(err.message).toBe('List domains failed: Something exploded');
    // No HTTP status — fetch never reached the server
    expect(err.status).toBeUndefined();
  });

  it('maps a non-Error throw (string, undefined) to ErrorType.Api with "Unknown error"', () => {
    const err = ShipError.fromFetchError('weird thing', 'Verify domain');
    expect(err.type).toBe(ErrorType.Api);
    expect(err.message).toBe('Verify domain failed: Unknown error');
    expect(err.status).toBeUndefined();
  });

  it('defaults operationName to "Request" when omitted', () => {
    const generic = new Error('boom');
    const err = ShipError.fromFetchError(generic);
    expect(err.message).toBe('Request failed: boom');
  });

  /**
   * Runtime failure shapes — CAPTURED, not guessed.
   *
   * `ship` runs on more engines than any one developer tests: an npm package on
   * Node, a Bun-compiled binary, a browser SDK (and `@shipstatic/drop`) on
   * whatever the visitor has, and inside a Worker via `cloudflare/mcp`. A
   * failure must carry the same `ErrorType` on all of them, because clients
   * branch on that type and never on message strings — a refused connection
   * typed `internal_server_error` means an agent that retries on
   * `network_error` silently does not.
   *
   * **Every fixture below is a transcript**, captured 2026-08-12. Re-capture
   * with these three scripts:
   *
   * Node and Bun — run the same file under each:
   * ```js
   * for (const [label, url] of [['refused','http://127.0.0.1:1/'],
   *                             ['dns','http://no-such-host.invalid/'],
   *                             ['badUrl','ship']]) {
   *   try { await fetch(url); } catch (e) {
   *     console.log(label, e.constructor.name, e.name, e.code, JSON.stringify(e.message));
   *   }
   * }
   * ```
   *
   * The three engines — from `npm/ship` (playwright is already its browser
   * tier's dependency), serving a real origin so the failure is a genuine
   * transport failure rather than an `about:blank` artefact:
   * ```js
   * import { chromium, firefox, webkit } from 'playwright';
   * // launch each, page.goto(localOrigin), then page.evaluate the loop above.
   * // Aborts must target a HANGING endpoint: the first capture aborted a fetch
   * // to a refused port and the refusal won the race in webkit and firefox.
   * ```
   *
   * workerd — from `cloudflare`, `new Miniflare({ script })` running the same
   * loop and returning it as JSON.
   *
   * A `reset` row needs a server that destroys the socket on connect; it was
   * captured the same way and yields Bun `code: 'ECONNRESET'`.
   */
  describe('runtime failure shapes', () => {
    /**
     * The shape runner: an object carrying exactly what the runtime carried.
     * `Object.assign(new Error(...), { name, code })` reproduces a
     * `DOMException` closely enough for classification, which reads `name`.
     */
    const shape = (ctor: 'Error' | 'TypeError', message: string, code?: string): Error => {
      const e = ctor === 'TypeError' ? new TypeError(message) : new Error(message);
      return code === undefined ? e : Object.assign(e, { code });
    };

    /** undici rejects with the spec's TypeError and hangs the detail off `cause`. */
    const undici = (code: string, causeMessage: string): TypeError =>
      Object.assign(new TypeError('fetch failed'), {
        cause: Object.assign(new Error(causeMessage), { code }),
      });

    const UNABLE = 'Unable to connect. Is the computer able to access the url?';

    // ── transport failures: every engine, one type ───────────────────────────
    it.each([
      ['node 22 • refused', undici('ECONNREFUSED', 'connect ECONNREFUSED 127.0.0.1:45999')],
      ['node 22 • dns', undici('ENOTFOUND', 'getaddrinfo ENOTFOUND no-such-host.invalid')],
      ['node 22 • reset', undici('ECONNRESET', 'read ECONNRESET')],
      // Bun rejects with a plain Error carrying a system code — not the spec's
      // TypeError — and collapses DNS failure into the refused shape.
      ['bun 1.3.14 • refused', shape('Error', UNABLE, 'ConnectionRefused')],
      ['bun 1.3.14 • dns', shape('Error', UNABLE, 'ConnectionRefused')],
      [
        'bun 1.3.14 • reset',
        shape('Error', 'The socket connection was closed unexpectedly.', 'ECONNRESET'),
      ],
      // The row that rules out an allowlist of codes: covering it that way
      // would mean enumerating BoringSSL's certificate table.
      [
        'bun 1.3.14 • tls',
        shape('Error', 'unknown certificate verification error', 'UNKNOWN_CERTIFICATE_ERROR'),
      ],
      ['chromium 151 • refused', shape('TypeError', 'Failed to fetch')],
      ['chromium 151 • dns', shape('TypeError', 'Failed to fetch')],
      [
        'firefox 153 • refused',
        shape('TypeError', 'NetworkError when attempting to fetch resource.'),
      ],
      // WebKit is why this table exists. `Load failed` carries no code and no
      // "fetch", so the previous message test read it as `Api` — every browser
      // SDK and `@shipstatic/drop` user on Safari was told a server answered
      // when nothing was exchanged.
      ['webkit 26.5 • refused', shape('TypeError', 'Load failed')],
      ['webkit 26.5 • dns', shape('TypeError', 'Load failed')],
    ])('%s → ErrorType.Network', (_label, thrown) => {
      const err = ShipError.fromFetchError(thrown, 'Ping');
      expect(err.type).toBe(ErrorType.Network);
      expect(err.isNetworkError()).toBe(true);
      expect(err.status).toBeUndefined();
      // The runtime's own sentence is relayed; only the TYPE is normalized.
      expect(err.message).toBe(`Ping failed: ${thrown.message}`);
      expect(err.cause).toBe(thrown);
    });

    // ── argument errors: fetch judging its own input, not the network ────────
    it.each([
      ['node 22', shape('TypeError', 'Failed to parse URL from ship')],
      ['bun 1.3.14', shape('TypeError', 'fetch() URL is invalid', 'ERR_INVALID_URL')],
      [
        'chromium 151',
        shape('TypeError', "Failed to execute 'fetch' on 'Window': Failed to parse URL from ship"),
      ],
      ['firefox 153', shape('TypeError', 'Window.fetch: ship is not a valid URL.')],
      ['webkit 26.5', shape('TypeError', 'URL is not valid or contains user credentials.')],
      ['workerd', shape('TypeError', 'Invalid URL: ship')],
    ])('%s • malformed URL → ErrorType.Api, on every engine', (_label, thrown) => {
      // These SIX AGREEING is the point. The previous rule tested the message
      // for "fetch", and chromium's and firefox's URL complaints both contain
      // it — so one mistake was `Network` on three engines and `Api` on three.
      const err = ShipError.fromFetchError(thrown, 'Ping');
      expect(err.type).toBe(ErrorType.Api);
    });

    // ── abort and timeout: classified by NAME, ahead of the Error gate ───────
    it('a user abort is Cancelled', () => {
      const err = ShipError.fromFetchError(
        Object.assign(new Error('This operation was aborted'), { name: 'AbortError', code: 20 }),
        'Ping',
      );
      expect(err.type).toBe(ErrorType.Cancelled);
      expect(err.message).toBe('Ping was cancelled');
    });

    it('a deadline is Timeout, in the network category, and the sentence says so', () => {
      // The argument is unchanged and still decides the CATEGORY: not `Api`
      // (no server answered), not `Cancelled` (nobody cancelled) — what is
      // true is that nothing was exchanged, which is what `isNetworkError`
      // claims, and it is what makes a timeout retryable beside a refused
      // connection.
      //
      // What changed on 2026-08-12 is the TYPE. One category could not carry
      // both verdicts a surface needs: every consumer that retries or
      // declines to report was right about a deadline, while every consumer
      // that rendered the category said "check your internet connection"
      // about a five-minute deploy ceiling.
      const err = ShipError.fromFetchError(
        Object.assign(new Error('The operation was aborted due to timeout'), {
          name: 'TimeoutError',
          code: 23,
        }),
        'Ping',
      );
      expect(err.type).toBe(ErrorType.Timeout);
      expect(err.isNetworkError()).toBe(true);
      expect(err.message).toBe('Ping timed out');
    });

    it('a deadline is not the caller at fault, so it stays out of isClientError', () => {
      // The membership that keeps a retry predicate honest: every consumer
      // whose "do not retry" rule is `isClientError()` — `web/my`'s query
      // client, this platform's own retry loop — must still see a deadline as
      // worth another attempt. Reading it as client-attributable would say
      // the caller erred, when what exhausted the ceiling was the network or
      // the server.
      const err = ShipError.timeout('Deploy timed out');
      expect(err.isClientError()).toBe(false);
      expect(err.isAuthError()).toBe(false);
      // Statusless, like every fault with no server rule to mirror.
      expect(err.status).toBeUndefined();
    });

    it('classifies by name even when the rejection is not an Error at all', () => {
      // A WHITE-BOX fence: every runtime on the table above has
      // `DOMException instanceof Error`, so this input cannot be produced by
      // any of them and the arm is unfalsifiable from outside. Planting the
      // impossible input is the recorded answer for that (root CLAUDE.md, the
      // constellation law's fence taxonomy) — without it, moving the name
      // check back inside the `instanceof Error` gate would go unnoticed.
      const notAnError = { name: 'AbortError', message: 'The operation was aborted.' };
      expect(ShipError.fromFetchError(notAnError, 'Ping').type).toBe(ErrorType.Cancelled);

      const timedOut = { name: 'TimeoutError', message: 'The operation timed out.' };
      expect(ShipError.fromFetchError(timedOut, 'Ping').type).toBe(ErrorType.Timeout);
    });

    it('a file that changed under the request is a file error, not a network one', () => {
      // Captured on Node 20 and 22: a body whose file changed after it was
      // picked rejects `TypeError: fetch failed`, with the reason beneath.
      // The TypeError alone reads as transport, which a caller retries.
      const unreadable = Object.assign(new Error('The blob could not be read'), {
        name: 'NotReadableError',
      });
      const beneath = ShipError.fromFetchError(
        new TypeError('fetch failed', { cause: unreadable }),
        'Deploy',
      );
      expect(beneath.type).toBe(ErrorType.File);
      expect(beneath.isNetworkError()).toBe(false);
      expect(beneath.status).toBeUndefined();
      expect(beneath.message).toBe('A file changed while it was being uploaded. Deploy again.');

      const bare = ShipError.fromFetchError(unreadable, 'Deploy');
      expect(bare.type).toBe(ErrorType.File);
      // What the runtime rejected with is the cause, as on the network and
      // timeout arms: the sentence names no file, so the cause is the trace.
      expect(beneath.cause).toBeInstanceOf(TypeError);
      expect(bare.cause).toBe(unreadable);
      expect(beneath.details).toBeUndefined();
      // The same TypeError with any other reason beneath stays transport.
      const refused = new TypeError('fetch failed', { cause: new Error('ECONNREFUSED') });
      expect(ShipError.fromFetchError(refused, 'Deploy').type).toBe(ErrorType.Network);
    });

    it('a coded Error is transport evidence; an uncoded plain one is not', () => {
      expect(ShipError.fromFetchError(shape('Error', 'x', 'ConnectionRefused')).type).toBe(
        ErrorType.Network,
      );
      expect(ShipError.fromFetchError(new Error('x')).type).toBe(ErrorType.Api);
    });

    it('workerd is the recorded gap: a plain Error with no code and no shared sentence', () => {
      // Captured, not assumed — and deliberately NOT patched with a dialect
      // string. workerd's two failure modes produce two unrelated sentences,
      // so no message test could cover it honestly, and the one consumer that
      // runs ship there (`cloudflare/mcp`) reaches the API through a service
      // BINDING, which is in-process and produces no transport rejection.
      // This test states the limitation so it is a known price, not a surprise.
      expect(
        ShipError.fromFetchError(shape('Error', 'Network connection lost.'), 'Ping').type,
      ).toBe(ErrorType.Api);
    });
  });
});

describe('assertShipJsonSyntax', () => {
  // Syntax only. Schema evolves on the server, so anything a client judges
  // beyond these two properties could reject a config a newer platform accepts.
  it('accepts any well-formed JSON object, including keys it does not know', () => {
    expect(() => assertShipJsonSyntax('{}')).not.toThrow();
    expect(() => assertShipJsonSyntax('{"cleanUrls":true}')).not.toThrow();
    // A future schema field must not be rejected by an older client.
    expect(() => assertShipJsonSyntax('{"somethingInventedLater":{"a":1}}')).not.toThrow();
  });

  it('rejects the hand-edit mistakes that otherwise cost an upload round-trip', () => {
    const broken = [
      '{"redirects":[],}', // trailing comma
      '{ // a comment\n"cleanUrls":true}', // JSONC habit
      "{'cleanUrls':true}", // single quotes
      '{cleanUrls:true}', // unquoted key
      '{“cleanUrls”:true}', // smart quotes pasted from docs
      '', // empty file
    ];
    for (const text of broken) {
      expect(() => assertShipJsonSyntax(text), text).toThrow(ShipError);
    }
  });

  it('strips a UTF-8 BOM rather than rejecting it, matching the server', () => {
    // Windows editors and PowerShell redirects write one; the server accepts
    // it, so rejecting here would be a false negative.
    expect(() => assertShipJsonSyntax('﻿{"cleanUrls":true}')).not.toThrow();
  });

  it('says one sentence for every fault, the one the API says too', () => {
    const sentence =
      'ship.json must be one JSON object, like {}. Check its commas, quotes and brackets, and remove any comments.';
    expect(SHIP_JSON_SYNTAX_REFUSAL).toBe(sentence);
    for (const text of ['{"redirects":[],}', '[]', '// a comment\n{}']) {
      expect(() => assertShipJsonSyntax(text), text).toThrow(sentence);
    }
  });

  it('rejects valid JSON that is not an object', () => {
    for (const text of ['[]', '"a string"', '42', 'null', 'true']) {
      expect(() => assertShipJsonSyntax(text), text).toThrow(ShipError);
    }
  });

  it('reports Config, where the server reports Validation for a config it refuses', () => {
    try {
      assertShipJsonSyntax('{oops}');
      throw new Error('expected a throw');
    } catch (err) {
      expect(isShipError(err)).toBe(true);
      expect((err as ShipError).type).toBe(ErrorType.Config);
    }
  });
});
