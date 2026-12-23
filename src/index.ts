/**
 * @file Shared TypeScript types, constants, and utilities for the ShipStatic platform.
 * This package is the single source of truth for all shared data structures.
 */

// =============================================================================
// DEPLOYMENT TYPES
// =============================================================================

/**
 * Deployment status constants
 */
export const DeploymentStatus = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  DELETING: 'deleting',
} as const;

export type DeploymentStatusType = (typeof DeploymentStatus)[keyof typeof DeploymentStatus];

/**
 * Where a deployment came from — the origin-tracking vocabulary.
 *
 * A closed set with many authors. It lived in the API's config until
 * 2026-08-06, where being server-side made it unenforceable in the one
 * direction that matters — every client wrote a bare string, and a value
 * outside the set was **silently dropped** by the server, so a typo did not
 * fail anywhere. It stopped recording where deploys came from and said nothing.
 *
 * **The origin law: origin is declared by whatever we control — our code where
 * we ship code, our URL where we ship only a URL.** One rule decides every
 * member here and every future one:
 *
 * - **Where the platform ships CODE, the code declares it.** `web`, `sdk`,
 *   `cli`, `git`, `n8n` and `vsc` are surfaces this platform authors, so
 *   each names itself in its own source and nothing external is needed to
 *   tell them apart. A first-party WRAPPER counts as code even when it is a
 *   manifest: the GitHub Action composes an invocation of the `ship` CLI and
 *   relabels it through {@link SHIP_VIA_ENV}.
 *
 * **And only a surface that DEPLOYS gets a member — `@shipstatic/drop` is the
 * recorded refusal.** The widget collects and validates files and hands raw
 * `File[]` to its embedder, whose own SDK call is the deploy; drop makes no
 * upload call anywhere, so a `drp` member would be a word nothing can emit.
 * Those deploys read `sdk`, which is the truth: the embedder is a program
 * embedding the SDK directly. Mint the member the day drop grows an upload
 * arm, not before.
 * - **Where the platform ships only a URL, the URL declares it.** A
 *   marketplace listing runs somebody else's client against a bare endpoint —
 *   every one of them the same server speaking the same protocol, and
 *   indistinguishable in a request. The only thing such a listing's traffic
 *   has in common is the URL its users were handed, so the hosted MCP serves
 *   one DOOR per listing and the door's path IS the value: `gpt`, `cld`,
 *   `crs`, `cpl`.
 *
 * **A member names the most specific surface the platform can honestly
 * claim**, which is what makes the two FALLBACKS fallbacks rather than peers
 * of the named surfaces. `mcp` is any MCP host that was never handed a door of
 * its own; `api` is a call that reached the REST API naming nothing at all.
 * Guessing past either would be inventing attribution rather than recording
 * it, which is the one thing this vocabulary exists to prevent.
 *
 * Every member is three lowercase characters — the property that lets a
 * channel door's path and its attribution be spelled the same. The suite pins
 * both the width and the channel members by name.
 */
export const DeploymentVia = {
  /** The web dashboard. */
  WEB: 'web',
  /** A program embedding the SDK directly. */
  SDK: 'sdk',
  /** The `ship` CLI. */
  CLI: 'cli',
  /** Any MCP host with no door of its own — the stdio server included. The family fallback. */
  MCP: 'mcp',
  /** The GitHub Action. */
  GIT: 'git',
  /** The n8n community node. */
  N8N: 'n8n',
  /** Channel: the ChatGPT plugin → `mcp.<domain>/gpt`. */
  GPT: 'gpt',
  /** The VS Code extension. */
  VSC: 'vsc',
  /** Channel: the Claude connectors directory listing → `mcp.<domain>/cld`. */
  CLD: 'cld',
  /** Channel: the Cursor marketplace listing → `mcp.<domain>/crs`. */
  CRS: 'crs',
  /** Channel: the Claude directory's plugin listing → `mcp.<domain>/cpl`. */
  CPL: 'cpl',
  /**
   * The Gemini CLI extension, before plugin 3.1. Only those older installs
   * send it: the extension now names the hosted MCP's bare URL, which reads
   * `mcp`.
   */
  GMN: 'gmn',
  /**
   * A deploy that reached the REST API naming no origin at all — the
   * platform-wide fallback, one altitude below `mcp`'s family fallback.
   *
   * **The API stamps it, since 2026-08-15.** A deploy that names no origin —
   * or names one this vocabulary does not know — is stored as `api`, so a
   * stored `null` now means only that the row predates attribution.
   *
   * It was declared one wave ahead of that decision, deliberately: vocabulary
   * must exist before a consumer can adopt it, and adding a member costs a
   * full constellation convoy, so the word shipped first and the server
   * adopted it with no convoy standing between the decision and the deploy.
   */
  API: 'api',
} as const;

export type DeploymentViaType = (typeof DeploymentVia)[keyof typeof DeploymentVia];

/**
 * Core deployment object - used in both API responses and SDK
 */
export interface Deployment {
  /** The deployment hostname (e.g., 'happy-cat-abc1234.shipstatic.com') */
  readonly deployment: string;
  /** Full URL to the deployment (e.g., 'https://happy-cat-abc1234.shipstatic.com') */
  readonly url: string;
  /** Number of files in this deployment */
  readonly files: number;
  /** Total size of all files in bytes */
  readonly size: number;
  /** Current deployment status */
  status: DeploymentStatusType; // Mutable - can be updated
  /** Whether deployment has a ship.json config */
  readonly config: boolean;
  /** Whether deployment has a password set */
  readonly password: boolean;
  /** Labels for categorization and filtering (a word like `production`, or a key and a value like `env:production`). Always present, empty array when none. */
  labels: string[];
  /**
   * The client/tool that created this deployment. Every deployment created
   * today names one — {@link DeploymentVia.API} when the caller named nothing
   * the vocabulary knows — so `null` is historical: the row predates
   * attribution.
   *
   * Deliberately wider than {@link DeploymentViaType}: this is stored data,
   * and rows predate the vocabulary being closed. Narrowing the ENTITY would
   * be a claim about every row already in the database; narrowing the
   * REQUEST option ({@link DeploymentUploadOptions.via}) is a claim about
   * what a client may send, which is ours to make.
   */
  readonly via: string | null;
  /** Unix timestamp (seconds) when deployment was created */
  readonly created: number;
  /** Unix timestamp (seconds) when deployment expires, null if never */
  expires: number | null; // Mutable - can be updated
  /** Full URL to the deployment screenshot, rendered on the first request for it (e.g., 'https://screenshots.shipstatic.com/happy-cat-abc1234/a3f2c1b4d5e6f789') */
  readonly screenshot: string;
}

/**
 * Response from deployment creation. Extends Deployment with one-time fields
 * only present on creation (not on subsequent GET requests).
 */
export interface DeploymentCreateResponse extends Deployment {
  /** Claim URL for public deployments. Present when deployed without credentials. */
  readonly claim?: string;
}

/**
 * The half of a list response that is identical on every list.
 *
 * `GET /<collection>` answers exactly two fields — the collection under its
 * own plural noun, and this cursor — so the cursor is declared once here and
 * each response below adds only its noun. `cursor: null` means last page and
 * is the ENTIRE has-more signal, which is why there is no `has_more`.
 *
 * There is deliberately no `total`. A count is an aggregate over a
 * collection, not a property of a page; producing one would cost a COUNT
 * beside every page read, which is precisely what keyset pagination exists
 * to avoid. Counts live on the resource that summarises the collection —
 * `GET /account`'s `usage` for one caller, `GET /admin/stats` platform-wide.
 */
export interface ListResponse {
  /** Opaque cursor from this page; `null` on the last page. */
  cursor: string | null;
}

/**
 * Pagination options for every list endpoint. The response's `cursor` feeds
 * the next request; a `null` cursor means the last page. Omitting both
 * returns the server's default first page.
 *
 * A list answers `{ <collection>, cursor }` and nothing else — `cursor`
 * carries the entire has-more signal, so no redundant boolean, and no
 * `total`. **A count is an aggregate over a collection, not a property of a
 * page:** including one makes every read pay for a full scan it did not ask
 * for, which is precisely the cost keyset pagination exists to avoid.
 *
 * Counts therefore live on the summary resource that owns them —
 * `GET /account` (`usage`) for a caller's own totals, `GET /admin/stats` for
 * platform-wide ones. Ask for a count when you want a count; ask for a page
 * when you want a page.
 */
export interface ListOptions {
  /** Maximum number of items to return in one page. */
  limit?: number;
  /** Opaque cursor from the previous page's response. */
  cursor?: string;
}

/**
 * Response for listing deployments
 */
export interface DeploymentListResponse extends ListResponse {
  /** Array of deployments */
  deployments: Deployment[];
}

/**
 * Acknowledgement of `DELETE /deployments/:deployment` — and the shape every
 * mutation with no entity left to return follows.
 *
 * **The law:** a mutation answers with the resource it affected. If the
 * resource still exists, that means the entity itself (`Deployment`,
 * `Domain`, …). Otherwise it means this: the resource noun carrying the
 * item's canonical key, plus the resource's own state field — and ONLY when
 * the resource survived in a transitional state, as an async deletion's does.
 * Where the resource is simply gone, the key alone is the whole answer
 * ({@link DomainDeleteResponse}, {@link TokenDeleteResponse}).
 *
 * Put positively: **an acknowledgement is a projection of the resource** —
 * its key, plus its own state field where the state changed. That is the
 * test to apply, and it is sharper than "no constant", which this shape
 * would fail on its own terms: `status` here is the literal `'deleting'` on
 * every success, exactly as fixed as a `changed: true` would be.
 *
 * The difference is not how predictable the value is, it is what the field
 * IS. `status` is the deployment's own field — the same one `GET
 * /deployments/:deployment` returns — so this response is `Deployment`
 * narrowed to two members, and a client renders it with the code it already
 * has. `changed: true`, `queued: true` and `success: true` are not fields of
 * any entity; they exist only to assert that the call worked, which the
 * status code already said. Sync versus accepted is likewise the status
 * code's job — 200 versus 202 — not a boolean's.
 *
 * No prose either (`message`): an acknowledgement is data, and each surface
 * composes its own copy.
 *
 * It states where the deployment IS, not what the call did: a repeat finds
 * the row already `deleting` and answers this same object again, at 202.
 */
export interface DeploymentDeleteResponse {
  /** The deployment hostname that was marked for removal */
  readonly deployment: string;
  /** The state the deployment is in while background cleanup runs */
  readonly status: DeploymentStatusType;
}

// =============================================================================
// DOMAIN TYPES
// =============================================================================

/**
 * A domain's STANDING: the one derived word, and what it asks of the owner.
 *
 * Not a DNS state and not a lifecycle. It answers the only question a reader
 * of a domain actually has, which is "what, if anything, do I have to do about
 * this one":
 *
 * - `live`: it serves the linked deployment. Nothing to do. Open it.
 * - `unlinked`: DNS is verified and nothing is published there, so a visitor
 *   meets the platform's reserved page. Link a deployment.
 * - `unverified`: the required DNS records are not all in place yet, in full
 *   or in part. Configure DNS.
 * - `paused`: the plan no longer has room for it. DNS is intact and the
 *   platform has stopped serving it; nothing DNS-shaped will help.
 *
 * **Derived, with exactly one owner: `domainStatus(row)` in the platform's
 * `shared/db/domains.ts`, beside `domainMapping(row)`.** The precedence is
 * policy rather than arithmetic, and it is stated here ONCE so that no
 * consumer has to restate it:
 *
 * ```
 * paused !== null               -> 'paused'
 * verification !== 'verified'   -> 'unverified'   (DNS comes first)
 * deployment === null           -> 'unlinked'
 * otherwise                     -> 'live'
 * ```
 *
 * This constant is the PUBLISHED RECORD of that rule, not a second
 * implementation of it. A consumer reads the word off the wire and switches
 * on it; a consumer that recomputes it from `deployment` and `verification`
 * has become the fourth copy of a precedence that drifts, which is exactly
 * how an unlinked domain wore a green "success" dot for months.
 *
 * The raw facts are still on the row, each said once, for a reader who wants
 * one of them specifically: {@link Domain.verification}, {@link Domain.verified},
 * {@link Domain.deployment}, {@link Domain.paused}.
 *
 * Note this is a repurposing of a wire name, which the API compatibility law
 * otherwise forbids: until types 3.0.0 `status` carried the DNS enum
 * (`pending`, `partial`, `success`) with `paused` glued on at the API's
 * projection. The exception was granted deliberately on 2026-09-20, on the
 * grounds that `status` is the right name for this and a `standing` beside a
 * deprecated `status` would preserve the half-design forever. It is recorded
 * beside the law it bends and is not precedent.
 */
export const DomainStatus = {
  LIVE: 'live',
  UNLINKED: 'unlinked',
  UNVERIFIED: 'unverified',
  PAUSED: 'paused',
} as const;

export type DomainStatusType = (typeof DomainStatus)[keyof typeof DomainStatus];

/**
 * The DNS fact: how far the platform's one verifying act has got.
 *
 * - `pending`: the site's CNAME does not point at the platform.
 * - `partial`: it does, and the rest does not. Only a `www` domain has a
 *   rest, the apex A record, which serves nothing but the redirect to `www`,
 *   and which counts only while it is the apex's one address.
 * - `verified`: every required record does. Platform names are born here,
 *   having no records to configure.
 *
 * **The CNAME divides the three because it is the record that serves the
 * site.** `partial` says the site is served and only the redirect is missing;
 * an apex A record without the CNAME serves nothing, so it is `pending`. The
 * owner's letter does not depend on that: for the owner, DNS is valid or
 * invalid, `verified` against either other word, and on a domain that has
 * verified before the move out of `verified` is the one edge the operator and
 * the owner are told about (`cloudflare/consumer`'s `verifyDnsMapping`).
 *
 * Written by the DNS verifier and at birth, and by nothing else. **It is the
 * only field that says whether DNS is verified NOW**: its sibling instant
 * {@link Domain.verified} is monotonic and answers when it last was. A reader
 * who only wants to know whether to go and fix DNS reads {@link Domain.status};
 * this field is the diagnostic underneath it, and it is the ONLY place
 * `partial` is distinguishable from `pending`. Do not fold that distinction
 * into `status`: the standing says what to do, and "configure DNS" is the
 * same instruction either way.
 *
 * **On the noun, decided twice (2026-09-20), with the refusals recorded here
 * because an unrecorded one gets re-proposed forever.** `records` was the
 * first choice and is refused: on this same resource it would be a state word
 * on {@link Domain} and an array of DNS records on `DomainRecordsResponse`,
 * and the audience reading both schemas is largely agents. `dns` is refused
 * because it is taken twice over, by the provider lookup on
 * `GET /domains/:domain/dns` and by the column of that name. `verification`
 * is the platform's own family noun, shared by the `verify_dns` job, the
 * `POST /domains/:domain/verify` route, the {@link Domain.verified} instant
 * and the {@link Domain.verifications} count, so the three read as one act.
 * Its near-twin with `verifications` survives only in prose: in code the
 * compiler separates a string from a number.
 */
export const DomainVerification = {
  PENDING: 'pending',
  PARTIAL: 'partial',
  VERIFIED: 'verified',
} as const;

export type DomainVerificationType = (typeof DomainVerification)[keyof typeof DomainVerification];

/**
 * Core domain object - used in both API responses and SDK.
 *
 * Read as four groups, which is the order the fields are in, because that
 * order is what a reader sees (`ship domains get` renders the wire's own key
 * order). Identity, then the one derived word, then each raw fact said once:
 *
 * - **identity**: `domain`, `url`
 * - **the standing**: `status`, derived from the three facts below and owned
 *   in one place ({@link DomainStatus})
 * - **the link fact**: `deployment` (what), `linked` (when), `links` (how many)
 * - **the DNS fact**: `verification` (what), `verified` (when it reached its
 *   terminal state), `verifications` (how many attempts)
 * - **the plan fact**: `paused`, an instant
 * - and the housekeeping every resource carries: `labels`, `created`
 *
 * The two trios are the same shape on purpose. Two words double as an
 * instant's name on the same object (`status: 'paused'` beside `paused`,
 * `verification: 'verified'` beside `verified`); the one-instant law forbids
 * an `At` suffix, so this is the honest shape, and it reads as a sentence:
 * paused, and when.
 */
export interface Domain {
  /** The domain name */
  readonly domain: string;
  /** Full URL to the domain (e.g., 'https://www.example.com') */
  readonly url: string;
  /** What this domain needs from its owner: the one word to read. See {@link DomainStatus} for the precedence and its owner. */
  status: DomainStatusType;
  /** The deployment hostname this domain points to (null = domain added but not yet linked) */
  deployment: string | null; // Mutable - can be updated to point to different deployment
  /** Unix timestamp (seconds) when deployment was last linked, null if never linked */
  linked: number | null;
  /** Total deployment links */
  links: number;
  /** How far DNS verification has got. See {@link DomainVerification}. */
  verification: DomainVerificationType;
  /**
   * When DNS LAST became verified, or null if it never has.
   *
   * MONOTONIC: nothing clears it, so a domain whose records later move away
   * keeps the stamp it earned and reads "not verified now, last was <date>".
   * A domain that comes back is RE-STAMPED, which is what makes the word
   * "last" true rather than aspirational.
   * It answers a HISTORY question and decides nothing — {@link verification}
   * is the present tense and is what every DNS decision reads. A consumer
   * testing this for null to mean "not verified" gets the wrong answer for
   * exactly the domain that needs attention.
   */
  verified: number | null;
  /** Total DNS verification attempts */
  verifications: number;
  /** Unix timestamp (seconds) when plan enforcement paused serving, null while the plan has room for it */
  paused: number | null;
  /** Labels for categorization and filtering (a word like `production`, or a key and a value like `env:production`). Always present, empty array when none. */
  labels: string[];
  /** Unix timestamp (seconds) when domain was created */
  readonly created: number;
}

/**
 * Return shape of `domains.set()` — `Domain` plus an SDK-derived flag indicating
 * whether the underlying `PUT /domains/:name` created the record (HTTP 201) or
 * updated an existing one (HTTP 200).
 *
 * `isCreate` is not part of the wire format — the API returns a plain `Domain`
 * body. The SDK derives the flag from the HTTP status code so callers (notably
 * the CLI) can format different output for the create vs repoint paths without
 * a second round-trip.
 */
export interface DomainSetResult extends Domain {
  /** `true` when this call created a new domain; `false` when it updated an existing one. */
  isCreate: boolean;
}

/**
 * Response for listing domains
 */
export interface DomainListResponse extends ListResponse {
  /** Array of domains */
  domains: Domain[];
}

/**
 * Acknowledgement of `DELETE /domains/:domain`. The row is gone, so there is
 * no state to state — the canonical domain name is the whole answer. See
 * {@link DeploymentDeleteResponse} for the law.
 */
export interface DomainDeleteResponse {
  /** The domain name that was removed, normalized */
  readonly domain: string;
}

/**
 * Acknowledgement of `POST /domains/:domain/verify` (202). The DNS check is
 * queued, not performed — the accepted status code says so, and the domain's
 * own status is unchanged until the check runs, which is why none is stated
 * here. See {@link DeploymentDeleteResponse} for the law.
 */
export interface DomainVerifyResponse {
  /** The domain whose DNS verification was queued, normalized */
  readonly domain: string;
}

/**
 * DNS record types supported for domain configuration
 */
export type DnsRecordType = 'A' | 'CNAME';

/**
 * DNS record required for domain configuration
 */
export interface DnsRecord {
  /** Record type (A for apex, CNAME for subdomains) */
  type: DnsRecordType;
  /** The DNS name to configure */
  name: string;
  /** The value to set (IP for A, hostname for CNAME) */
  value: string;
}

/**
 * DNS provider information for a domain
 */
export interface DnsProvider {
  /** Provider name (e.g., "Cloudflare", "GoDaddy"), null if unknown */
  name: string | null;
  /**
   * The provider's DNS dashboard, where the records get added, null where the
   * provider is unknown or has no known console. Optional on the type by the
   * additive-evolution law: published API versions may predate the field.
   */
  url?: string | null;
}

/**
 * Response for domain DNS provider lookup
 */
/**
 * What a DNS lookup found for a domain. An envelope rather than a bare
 * {@link DnsProvider} because a lookup can succeed and learn more than the
 * provider later; the shape is named so a consumer can hold one.
 */
export interface DnsLookup {
  /** The provider serving this domain's DNS, absent when unidentified */
  provider?: DnsProvider;
}

/**
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface DomainDnsResponse {
  /** The domain name */
  domain: string;
  /** DNS provider information, null if not yet looked up */
  dns: DnsLookup | null;
}

/**
 * Response for `GET /domains/:domain/share`: the domain plus the link that
 * lets someone else complete its DNS setup without an account.
 *
 * The link is FINISHED, on the deployment claim's grammar: the API composes
 * it from the salted setup hash and the one environment dimension it owns,
 * and no client ever parses or assembles one. What a client receives is the
 * setup URL, ready to hand off. The one thing a client may add is a fragment
 * naming a section of the page it opens, {@link SETUP_TROUBLESHOOTING_ANCHOR}:
 * that addresses a place in the instructions, not the instructions. Refused
 * (2026-09-26): answering the section's link as a second field here. It would
 * be one more field on every surface that relays this response (the SDK, the
 * CLI, both MCPs, n8n) to carry one anchor that only the console reads.
 *
 * `/admin/domains/:domain/share` answers the same shape, which is the admin
 * law working: the operator surface is the public grammar with a prefix.
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface DomainShareResponse {
  /** The domain the setup link is for */
  readonly domain: string;
  /** The shareable setup link, carrying the salted hash that authorizes the share */
  readonly url: string;
}

/**
 * The anchor of the troubleshooting section on a domain's setup instructions
 * page, so a link can open the page there: `${share.url}#troubleshooting`.
 *
 * The API's instructions template gives the section this id and the console's
 * connect page links to it: two repos, one spelling, which is why it lives
 * here. The section is written for the domain's own DNS provider, which is why
 * the console sends a stuck reader to it rather than to the general docs. If
 * the spellings ever diverged, nothing would fail: the link would open the page
 * at its top and nobody would be told, the silent-drift class this
 * constitution exists to delete.
 */
export const SETUP_TROUBLESHOOTING_ANCHOR = 'troubleshooting';

/**
 * Response for domain DNS records
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface DomainRecordsResponse {
  /** The domain name */
  domain: string;
  /** The apex (registered) domain where DNS records are managed */
  apex: string;
  /** Required DNS records for configuration */
  records: DnsRecord[];
}

/**
 * The envelope an `Idempotency-Key` must fit, and how long a replay lasts.
 *
 * Format lives here rather than on the server alone by the format-vs-policy
 * rule: a client can decide offline whether a key is well-formed, and the
 * API would reject the same value the same way.
 */
export const IDEMPOTENCY_KEY_CONSTRAINTS = {
  /**
   * HTTP header name. Here for the same reason {@link CALLER.HEADER} is: a
   * wire header has two ends, and the package that owns the value's format
   * is the only place both ends can read its name from.
   */
  HEADER: 'Idempotency-Key',
  MAX_LENGTH: 256,
  /** How long a stored 201 stays replayable. */
  WINDOW_SECONDS: 24 * 60 * 60,
} as const;

/**
 * The most one deploy request may carry, and the framing a client counts
 * toward it. A deployment larger than one request arrives in several: a
 * declaration with its {@link DEPLOY_FIELDS.MANIFEST}, then
 * {@link API_PATHS.DEPLOYMENT_FILES} for the rest.
 *
 * Framing, not plan policy, which is why it is static rather than delivered
 * by `/limits`: a client splitting at a smaller number is always correct.
 *
 * **`MAX_BYTES` is a one-way door.** This package is bundled into every
 * published client, so an installed client keeps its cap forever. Raising it
 * is free (an older client splits smaller, which is always valid); lowering
 * it turns every installed client's largest request into a refusal.
 *
 * 64 MiB because it holds the largest file any plan allows (50 MiB) with its
 * framing, keeps a request inside the API's memory, finishes within the
 * SDK's request timeout at 2.5 Mbit/s, and sits under the edge's 100 MiB
 * request limit. Measured on the development environment at the boundary
 * (2026-10-18), a request of exactly 64 MiB, one 50 MiB file and 14 MiB of
 * others, stored in under half a second of CPU, sent with or without a
 * `Content-Length`, alone or two at once. What a request costs when its
 * files are rewritten is the API's to bound, and it does so per file.
 */
export const DEPLOY_REQUEST_CONSTRAINTS = {
  /** The most one deploy request may carry, as `Content-Length` counts it. */
  MAX_BYTES: 64 * 1024 * 1024,
  /**
   * The most multipart framing one part adds beyond its bytes and its name,
   * and the body's closing delimiter at most the same. A ceiling by the
   * multipart standard (a boundary is at most 70 characters), not a
   * measurement.
   */
  PART_OVERHEAD: 256,
} as const;

/**
 * Normalize a `via` value from any transport — trimmed, lowercased, and a
 * member of {@link DeploymentVia}, or `undefined`.
 *
 * A format rule by this package's own test: a client can decide offline
 * whether a value is well-formed, and the API reaches the same verdict on the
 * same input. It lived server-side until 2026-08-06, which meant clients could
 * only learn their label was unusable by noticing analytics had gone quiet.
 *
 * **Not knowing your `via` is not an error** — an unrecognized value yields
 * `undefined` rather than throwing, because origin tracking is telemetry and a
 * deploy must never fail over it. A caller that has an honest default should
 * prefer it (`normalizeVia(process.env.SHIP_VIA) ?? DeploymentVia.CLI`): the
 * deploy really did come from the CLI, so recording that beats recording
 * nothing.
 */
export function normalizeVia(value: unknown): DeploymentViaType | undefined {
  if (!value || typeof value !== 'string') return undefined;
  const via = value.trim().toLowerCase();
  return (Object.values(DeploymentVia) as string[]).includes(via)
    ? (via as DeploymentViaType)
    : undefined;
}

/**
 * Validate an idempotency key, returning the trimmed value or `undefined`
 * when none was supplied. Throws {@link ShipError.validation} when the value
 * cannot be sent — the same verdict the API would reach, reached earlier.
 */
export function validateIdempotencyKey(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw ShipError.validation('Idempotency key must be a string.');
  }
  const key = value.trim();
  if (!key) {
    throw ShipError.validation('Idempotency key must not be empty.');
  }
  if (key.length > IDEMPOTENCY_KEY_CONSTRAINTS.MAX_LENGTH) {
    throw ShipError.validation(
      `Idempotency key must be at most ${IDEMPOTENCY_KEY_CONSTRAINTS.MAX_LENGTH} characters.`,
    );
  }
  return key;
}

/**
 * Response for `GET /labels` — every label in use across the caller's
 * deployments, domains and tokens, grouped and ordered by last use.
 *
 * The one plural noun outside the list contract, deliberately: labels have
 * no identity, no row and no `created`, so there is nothing for a keyset
 * cursor to resume after, and its consumer is an autocomplete that wants the
 * whole set. Bounded by `PAGINATION.GLOBAL_LIMIT` rather than paginated.
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface LabelsResponse {
  readonly labels: string[];
}

/**
 * Response for `POST /setup` — the DNS instructions for one domain, written
 * for a human to follow at their registrar.
 *
 * `custom` is the provider-specific walkthrough when the provider is known;
 * `generic` always answers, so a caller never has nothing to show.
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface SetupInstructionsResponse {
  /** The domain the instructions are for — a report names its subject */
  readonly domain: string;
  /** One-line summary of what to do */
  readonly tldr: string;
  /** Provider-specific instructions, null when the provider is unknown */
  readonly custom: string | null;
  /** Provider-agnostic instructions — always present */
  readonly generic: string;
  /** The identified DNS provider, null when unknown */
  readonly provider: string | null;
}

/**
 * `POST /domains/validate` — a report answering "is this name usable, and if
 * not, why".
 *
 * An unusable name is a legitimate ANSWER, not a failure, so this is a 200 and
 * the verdict rides the body. `reason` was named `error` until 2026-07-29,
 * which collided with {@link ErrorResponse}'s reserved key — there `error` is
 * an `ErrorType` a client branches on, here it is prose a client displays, and
 * one key cannot mean both. See {@link DeploymentDeleteResponse} for the law.
 */
export interface DomainValidateResponse {
  /** Whether the domain's SHAPE is usable: format, and the caller's own rules. */
  valid: boolean;
  /** Normalized domain name, null when invalid */
  normalized: string | null;
  /**
   * Whether nobody has registered the name yet; null when invalid.
   *
   * It answers "would creating this be new", not "would a write succeed": `PUT
   * /domains/:domain` is an upsert, which is how a domain is re-pointed, so a
   * caller's OWN domain is unavailable here and writable there. Availability
   * does not depend on the kind of name.
   */
  available: boolean | null;
  /**
   * Why the name is unusable, displayed verbatim; null exactly when it IS
   * usable. A name is unusable when it is invalid OR unavailable, and both
   * carry a reason, so a client reads this field alone for the verdict and
   * invents no copy of its own.
   */
  reason: string | null;
}

// =============================================================================
// TOKEN TYPES
// =============================================================================

/**
 * Core deploy token object - used in both API responses and SDK.
 *
 * The secret is never here: it is shown once at creation
 * ({@link TokenCreateResponse.secret}) and never again, so an entity read
 * carries only the management identifier and lifecycle metadata.
 */
export interface Token {
  /** 7-char management identifier (e.g., "a1b2c3d") */
  readonly token: string;
  /**
   * The token's labels, which every deployment it uploads is also born with,
   * ahead of the upload's own. Always present, empty array when none.
   */
  labels: string[];
  /** Unix timestamp (seconds) when token was created */
  readonly created: number;
  /** Unix timestamp (seconds) when token expires, null for never */
  readonly expires: number | null;
  /** Unix timestamp (seconds) of the last request authenticated with this token, null if never used */
  readonly used: number | null;
}

/**
 * Response for listing tokens
 */
export interface TokenListResponse extends ListResponse {
  /** Array of tokens (the secret is never among them) */
  tokens: Token[];
}

/**
 * Response from token creation. Extends Token with the one field that
 * exists only on creation — the same shape as
 * {@link DeploymentCreateResponse}, because a 201 returns the resource it
 * created plus whatever is knowable only once.
 */
export interface TokenCreateResponse extends Token {
  /** The raw credential value (shown once at creation, then never again) */
  readonly secret: string;
}

/**
 * Acknowledgement of `DELETE /tokens/:token`. The credential is revoked and
 * its row is gone, so the management identifier is the whole answer. See
 * {@link DeploymentDeleteResponse} for the law.
 */
export interface TokenDeleteResponse {
  /** The 7-char management identifier that was revoked */
  readonly token: string;
}

// =============================================================================
// ACCOUNT TYPES
// =============================================================================

/**
 * Every plan an account can hold — the platform's whole plan vocabulary, in
 * one place, and nothing about what a plan is WORTH.
 *
 * A plan is a TIER and nothing else. Whether an account may act is a separate
 * fact (`Account.suspended`; deletion ends the session outright), so an
 * account keeps its tier through suspension and into deletion.
 *
 * - **Free** — `free`.
 * - **Billed** — `pro`, `team`. The plans a customer buys; the only plans
 *   Stripe knows about, and the only ones the platform never sets by hand —
 *   each is derived from the Stripe Subscription, which names its plan on the
 *   Price it is on. They form a ladder: a dearer tier is a superset of the one
 *   below it, and the API says which is next in {@link Account.upgrade}.
 * - **Granted** — `scale`, `sponsored`. Paid plans the operator confers by
 *   hand, never reached through Checkout: no Stripe subscription and no
 *   Stripe object behind them. These and `free` are the only plans an
 *   operator can set; a billed plan is only ever Stripe's to confer.
 *
 * The numbers each plan confers — caps, sizes — are POLICY and are delivered
 * by the API (`GET /plans`, `GET /account`, `GET /limits`), never published
 * here: a price or a cap in a published package is pinned to whatever version
 * a client installed (`CLAUDE.md`, "Validation: format vs policy").
 */
export const AccountPlan = {
  FREE: 'free',
  PRO: 'pro',
  TEAM: 'team',
  SCALE: 'scale',
  SPONSORED: 'sponsored',
} as const;

export type AccountPlanType = (typeof AccountPlan)[keyof typeof AccountPlan];

/**
 * The four things an account ACCUMULATES, and therefore the four things a
 * plan caps. One word for the count and for the ceiling: `Account.usage` and
 * `Account.caps` are the same shape, so a surface renders "2 of 3" by
 * dividing one by the other and can never divide by a different denominator
 * than the 403 uses.
 *
 * All four are counts plans SELL, and every plan publishes a number for each.
 * A platform domain (`my-app.shipstatic.com`) is among them: the namespace
 * is the platform's, so every plan bounds how many names one account may take
 * from it — which is not the address every deployment gets by construction
 * (`happy-cat-abc1234.shipstatic.com`), one per deployment and bounded by
 * `deployments` already.
 *
 * Every cap carries a number on every plan — never `null`, never
 * "unlimited" — so no consumer needs an "is it bounded?" branch. A cap of `0`
 * means the plan does not have the feature at all; a cap of `N` bounds
 * creation, and what an account already holds above a cap stays until a plan
 * TRANSITION fits it: excess domains are paused, newest first, and members
 * are paused together while the account holds more than its cap. Deployments
 * never pause; above their cap they only block creation.
 *
 * A count is an aggregate over a collection, so it lives on the summary
 * resource that owns the collection: `GET /account` for one caller, `GET
 * /admin/stats` platform-wide. Lists answer pages and carry no `total` (see
 * {@link ListOptions}).
 */
export interface Caps {
  /**
   * Deployments — every row whatever its status, because that is what the cap
   * counts. (`GET /deployments` lists successful ones only; that is a
   * different question asked of a different resource.)
   */
  readonly deployments: number;
  /**
   * Platform domains (`my-app.shipstatic.com`): every row, paused ones
   * included, by the same rule as custom domains.
   */
  readonly platformDomains: number;
  /**
   * Hostnames the customer owns — every row, paused ones included. A paused
   * domain still occupies its slot, so deleting one is what frees capacity.
   * A downgraded account therefore reads honestly as "3 of 0".
   */
  readonly customDomains: number;
  /**
   * Member places. As `caps` it is how many people the plan allows in the
   * account, the owner included. As `usage` it is the members the account
   * has: one membership row each. A pending invitation holds a place too,
   * counted beside it as {@link AccountUsage.invitations}, so what stands
   * against this cap is {@link placesTaken}, members and invitations
   * together.
   */
  readonly members: number;
}

/**
 * What the account holds: every cap's count, and the pending invitations.
 *
 * A member place is taken by a member or by a pending invitation, and an
 * account never holds more of the two together than its plan's `members`
 * cap: the invite door refuses a new invitation when the places are taken,
 * and a move down a tier is booked only when the places fit the destination.
 * The count has no cap of its own, which is why it is a field of the usage
 * and not of {@link Caps}: the place it takes is a member's.
 *
 * Only a member pauses, though. An account over its members cap pauses every
 * member while it does not fit; a pending invitation pauses nobody and
 * counts toward no pause.
 */
export interface AccountUsage extends Caps {
  /**
   * Invitations still open: pending, and not yet expired. An expired one
   * holds nothing, whether or not a sweep has removed its row.
   */
  readonly invitations: number;
}

/** The member places an account has taken: its members, and its pending invitations. */
export function placesTaken(usage: Pick<AccountUsage, 'members' | 'invitations'>): number {
  return usage.members + usage.invitations;
}

/**
 * The kind each count of {@link AccountUsage} names, as a person reads it:
 * one and many. The one vocabulary every surface that says a count uses, the
 * api's cap refusals and the console's room notes alike, so "custom domain"
 * is one word wherever it is met. A person reads "ShipStatic domain" where
 * the code says platform domain; the code's word never reaches them.
 */
export const USAGE_KIND: Record<
  keyof AccountUsage,
  { readonly one: string; readonly many: string }
> = {
  deployments: { one: 'deployment', many: 'deployments' },
  platformDomains: { one: 'ShipStatic domain', many: 'ShipStatic domains' },
  customDomains: { one: 'custom domain', many: 'custom domains' },
  members: { one: 'member', many: 'members' },
  invitations: { one: 'invitation', many: 'invitations' },
};

/**
 * What an account holds beyond a set of caps, per kind, only the kinds that
 * are over: what a move down a tier must shed before it is booked, and what
 * the console notes on a cheaper card.
 *
 * Member places are read against `caps.members`: the places over the cap are
 * counted once ({@link placesTaken} less the cap), members are named first,
 * because a member over the cap has to go whatever else the account holds,
 * and what is over after them is the invitations to cancel. So two members
 * and one invitation against a cap of one is one member and one invitation,
 * and five members against the same cap is four members and no invitation.
 * The two domain kinds are read against their own caps. Deployments are not
 * read at all: nothing pauses them, and above their cap they only block
 * creation (see {@link Caps}).
 */
export function excessOver(usage: AccountUsage, caps: Caps): Partial<AccountUsage> {
  const places = Math.max(0, placesTaken(usage) - caps.members);
  const members = Math.max(0, usage.members - caps.members);
  const over = {
    members,
    invitations: places - members,
    customDomains: usage.customDomains - caps.customDomains,
    platformDomains: usage.platformDomains - caps.platformDomains,
  };
  return Object.fromEntries(Object.entries(over).filter(([, count]) => count > 0));
}

/**
 * Counts of kinds in words, people first: "4 members and 2 custom domains",
 * or nothing. The order is {@link USAGE_KIND}'s minus the two kinds a count never
 * names here, deployments and invitations, which have their own sentence
 * ({@link fitPhrase}).
 */
export function countPhrase(excess: Partial<AccountUsage>): string {
  return listOf(
    (['members', 'customDomains', 'platformDomains'] as const)
      .filter((kind) => (excess[kind] ?? 0) > 0)
      .map((kind) => counted(kind, excess[kind] ?? 0)),
  );
}

/**
 * What to do before an account fits a set of caps, in words: "remove 1
 * member and cancel 1 invitation", "remove 2 custom domains", "cancel 2
 * invitations", or nothing when it fits. Two verbs, because a member place is
 * freed two ways: a member is removed, a pending invitation is cancelled. The
 * api's change door and the console's room notes say this one phrase, so a
 * refusal and the note that preceded it cannot differ.
 */
export function fitPhrase(excess: Partial<AccountUsage>): string {
  const remove = countPhrase(excess);
  const invitations = excess.invitations ?? 0;
  return listOf([
    ...(remove ? [`remove ${remove}`] : []),
    ...(invitations > 0 ? [`cancel ${counted('invitations', invitations)}`] : []),
  ]);
}

/** "4 members", "1 custom domain". */
const counted = (kind: keyof AccountUsage, count: number): string =>
  `${count} ${count === 1 ? USAGE_KIND[kind].one : USAGE_KIND[kind].many}`;

/** "a", "a and b", "a, b and c". */
const listOf = (parts: readonly string[]): string =>
  parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
    : (parts[0] ?? '');

/**
 * A person's standing in an account. `owner` founded it and alone manages
 * billing, credentials, members and deletion; `member` uses its resources
 * exactly as the owner does. These are Better Auth's own organization roles,
 * and the only two the platform makes reachable.
 */
export type AccountRole = 'owner' | 'member';

/**
 * Whether the credential's standing currently admits it to the account's
 * resources. The owner is always `active`; a member is `active` while the
 * account fits its members cap and `paused` while it holds more members than
 * the plan allows, until the owner upgrades or removes members. The state
 * is derived on every request and never stored, and a paused member still
 * reads the account, switches accounts and leaves; every other request is
 * refused (403, `details.account: 'paused'`). A key or a deploy token is
 * account automation, not a person, and is always `active`.
 */
export type AccountAccess = 'active' | 'paused';

/**
 * The word a refusal about the account carries in `details.account`, so a
 * client can tell the two apart without reading the sentence:
 *
 * - `paused`: a 403. The person is a member, and the account holds more
 *   members than its plan allows (see {@link AccountAccess}).
 * - `unknown`: a 404. The account the request names ({@link ACCOUNT_HEADER})
 *   is one the person is not a member of, or one that does not exist; the
 *   two are indistinguishable by design. A tab whose person was removed from
 *   the account meets it on its next request.
 */
export const AccountRefusal = {
  PAUSED: 'paused',
  UNKNOWN: 'unknown',
} as const;

export type AccountRefusalType = (typeof AccountRefusal)[keyof typeof AccountRefusal];

/**
 * Core account object - used in both API responses and SDK
 * All fields are readonly to prevent accidental mutations
 */
export interface Account {
  /**
   * The account this response describes, by id: the name the console's URL
   * carries (`/<account>/`) and a session request sends in
   * {@link ACCOUNT_HEADER}. A machine credential IS its account, so the
   * response names the account the credential belongs to.
   */
  readonly account: string;
  /** User email address */
  readonly email: string;
  /**
   * The person's name, null where they have none (a magic-link signup);
   * the account is called by a name of its own, which is not on this wire.
   */
  readonly name: string | null;
  /** User profile picture URL, null if not set */
  readonly picture: string | null;
  /**
   * The plan the account is on, by its own name. A granted plan names
   * itself: a sponsored account reports `sponsored` and a scale one `scale`,
   * each with {@link billed} false. So a billed plan's name is a promise:
   * `pro` or `team` here always means a Subscription bills the account.
   */
  readonly plan: AccountPlanType;
  /**
   * True while the operator has suspended the account: reads and deletes
   * still work, every write is refused. The plan is unchanged underneath.
   */
  readonly suspended: boolean;
  /**
   * What the account currently holds: every cap's count, and the pending
   * invitations beside them — see {@link AccountUsage}.
   */
  readonly usage: AccountUsage;
  /**
   * What the account is allowed to hold, under {@link usage}'s cap keys, so
   * the pair divides. These are the account's EFFECTIVE caps: its plan's
   * numbers, plus whatever the operator granted it individually. The one key
   * of `usage` absent here is `invitations`, which has no cap of its own: a
   * pending invitation takes a member place, so it counts against `members`.
   */
  readonly caps: Caps;
  /**
   * The credential's standing in this account. Optional by the
   * additive-evolution law: a response that predates members names no
   * role, and a consumer reads `owner`, because every account then had
   * exactly one member. A key or a deploy token carries the owner's authority and reports
   * `owner` too.
   */
  readonly role?: AccountRole;
  /**
   * Whether that standing admits the credential today: see
   * {@link AccountAccess}. The API derives it from the same row that yields
   * {@link role}, so a console reads it here rather than re-deriving it from
   * the member counts. Optional by the additive-evolution law: a response
   * that predates members is always `active`.
   */
  readonly access?: AccountAccess;
  /**
   * The account's own standing, beside the credential's ({@link access}):
   * whether its MEMBERS are admitted today, `paused` while it holds more
   * members than its plan allows, until the owner upgrades or removes
   * members. It is {@link access} for everyone who is not the owner,
   * published for the account so the one person it never pauses can be told;
   * the API derives both from one rule, so a console reads the pause here
   * rather than re-deriving it from the member counts. Optional by the
   * additive-evolution law: a response that predates it is `active`.
   */
  readonly membership?: AccountAccess;
  /** Unix timestamp (seconds) when account was created */
  readonly created: number;
  /** Unix timestamp (seconds) when account was activated (first deployment), null if not yet activated */
  readonly activated: number | null;
  /** Last 4 characters of the API key for identification, null when no key generated */
  readonly hint: string | null;
  /**
   * Unix timestamp (seconds) of the API key's last use, null when never
   * used or no key generated. Optional on the type by the additive-evolution
   * law: published SDK versions may predate the field, so consumers read it
   * when present rather than forcing a lockstep SDK release.
   */
  readonly used?: number | null;
  /**
   * True while the Stripe Subscription's status is `past_due` and Stripe is
   * still retrying the card. The plan is unchanged — the account keeps
   * everything it has — so this is a banner, not a gate.
   *
   * A BOOLEAN rather than the status string: one fact for the console to act
   * on. It carries STRIPE'S OWN WORD (`past_due` → `pastDue`) rather than a
   * synonym, so no reader has to hold a translation; the full status string is
   * mirrored on the account row for the operator surface.
   */
  readonly pastDue: boolean;
  /**
   * Does Stripe bill this plan — is there a Subscription behind it? True for
   * every billed tier, including one no longer on the menu (a grandfathered
   * row keeps its subscribers), so a console cannot derive it from `/plans`.
   * It is what sends the account to the Customer Portal rather than to
   * Checkout, and what a granted plan (`scale`, `sponsored`) never is.
   */
  readonly billed: boolean;
  /**
   * The next plan up this account could move to: the cheapest sold plan that
   * offers more than its own, or `null` when none does (the top billed tier)
   * or the account cannot buy (a plan sold by conversation). One server-side
   * fact so that no surface derives "can this account upgrade, and to what"
   * from the menu — a grandfathered row has no menu price to compare, and a
   * conversation plan must never be sent to Checkout.
   */
  readonly upgrade: AccountPlanType | null;
  /**
   * The live Subscription's billing interval — Stripe's
   * `Price.recurring.interval`, mirrored — or `null` when no Subscription
   * bills the account (free and granted plans). It is what lets the console
   * offer the current plan's OTHER interval as a switch.
   */
  readonly interval: BillingInterval | null;
  /**
   * The pending plan change, or `null`. *Up is now, down is at period end*:
   * a downgrade is a Stripe Subscription Schedule that applies at `at`, and
   * until then the account keeps everything it paid for. Reversible —
   * `DELETE /billing/change` releases it.
   */
  readonly scheduled: ScheduledChange | null;
  /**
   * When the Subscription is set to END — Stripe's `cancel_at`, mirrored
   * (Unix seconds) — or `null` while it renews. Set by a cancellation in the
   * Customer Portal; the Portal is also where it is resumed. The console
   * needs it to ACT: no "cancel" offered to an account already cancelling,
   * and no plan change offered until it is resumed (the API refuses one).
   * Mirrored on the rule that survives: what the console must act on is
   * mirrored, what it would merely display is not.
   */
  readonly cancelAt: number | null;
  /**
   * Where this account may MOVE, as the change door would accept it: every
   * sold plan whose door is open, with the billing intervals that are legal
   * from where the account stands. It excludes the plan and cadence the
   * account already holds and the one move the door refuses, a dearer tier
   * at a shorter interval (an immediate move would mint a proration credit,
   * a deferred one would make a customer asking for more wait a year). The
   * rule's owner is the platform's plan table; a console feeds these
   * intervals into its own move model instead of restating it. Additive:
   * absent on responses that predate it, and a client then derives as it did.
   */
  readonly destinations?: PlanDestination[];
}

/**
 * One row of `Account.destinations`: a plan the account may move to, and the
 * intervals it may move to it with. `intervals` is never empty; a plan with
 * no legal cadence is simply absent from the list.
 */
export interface PlanDestination {
  readonly plan: AccountPlanType;
  readonly intervals: BillingInterval[];
}

/**
 * Acknowledgement of `DELETE /account` (202). Termination is asynchronous:
 * the deletion is accepted now and finished afterwards, so the answer states
 * the instant it was asked for. `deleted` is the account's state field, the
 * way `status` is a deployment's. See {@link DeploymentDeleteResponse} for
 * the law.
 */
export interface AccountDeleteResponse {
  /** The account whose deletion was accepted */
  readonly account: string;
  /** Unix timestamp (seconds) the deletion was requested; cleanup completes it */
  readonly deleted: number;
}

/**
 * Response from `PUT /account/key` — the account's single API key, minted in
 * place of whatever was there before.
 *
 * There is no entity to return: only the key's last-4 `hint` is durable
 * (`Account.hint`), and the plaintext exists exactly once, in this response.
 * The raw credential is `secret` on every surface that mints one — the same
 * field `TokenCreateResponse` carries — because one concept gets one name.
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface AccountKeyResponse {
  /** The raw API key (shown once at mint, then never again) */
  readonly secret: string;
}

// =============================================================================
// PERSON NAME
// =============================================================================

/**
 * The name a person is ADDRESSED by: their name, else their address. A
 * person always has an email and only sometimes a name (a magic-link signup
 * has none), so every surface that addresses one needs the same fallback,
 * and it lives here because two independent holders applied it, the API in
 * its letters and pulses and the console in its labels, with nothing but
 * their docblocks holding the copies together. The console cannot avoid
 * deriving it: a roster's rows come from the identity provider's own member
 * list, not from this wire.
 *
 * Coalesced with `||` rather than `??` deliberately: a provider that hands
 * back an empty or whitespace-only name is a name nobody can be called by.
 *
 * This is the ADDRESSING register. A surface that STATES the name as a fact
 * (an operator table, a CLI printout, a machine payload) shows it as stored
 * and marks absence its own way, and does not call this.
 */
export function personName(person: { name?: string | null; email: string }): string {
  return person.name?.trim() || person.email;
}

/**
 * The short form, where the room is narrow: the first word of the name, else
 * the address. The whole address rather than its local part, since a
 * truncated address still reads as an address while a bare local part reads
 * as a username the platform does not have. The sidebar, a greeting, and the
 * name an account is born with all read this.
 */
export function personShortName(person: { name?: string | null; email: string }): string {
  return person.name?.trim().split(' ')[0] || person.email;
}

// =============================================================================
// WIRE SURFACE
// =============================================================================

/**
 * Every path the public API answers on, declared once.
 *
 * The URL surface was written out in four places — the API's mounts, the
 * SDK's client, the dashboard's client, and the post-deploy smoke — so a
 * rename meant finding all four. The first three now read this table.
 *
 * The smoke (`cloudflare/api/smoke.mjs`) deliberately still spells its own:
 * five of its nine paths are `/admin/*`, which this table excludes by
 * design, and splitting one list between a registry and literals reads worse
 * than keeping it uniform.
 *
 * **What this guarantees, exactly.** Collection paths are mounted from here,
 * so producer and consumer cannot diverge. Item paths are declared here and
 * consumed by clients, but the API spells them relative to their mount
 * (`/:deployment/config`), so the table does not *generate* them — it is
 * held to them by `api/tests/architecture/api-paths.test.ts`, which fails if
 * any entry names a path no route answers. Some entries have no client yet
 * (`DEPLOYMENT_CONFIG`, `DOMAIN_PROPAGATION` — endpoints the SDK
 * deliberately does not reach); the fence is what keeps those honest rather
 * than merely asserted.
 *
 * **The operator surface is deliberately absent.** `/admin/*` paths belong
 * to `web/my`, for the same reason its row types do: this package is
 * published, and the operator surface is not public (see `CLAUDE.md`, "Admin
 * types"). A path here is a promise to every npm consumer; `/admin` is a
 * promise to one dashboard.
 *
 * Item paths are functions rather than templates so the key is interpolated
 * in one place, encoded the same way by every caller.
 */
export const API_PATHS = {
  DEPLOYMENTS: '/deployments',
  DEPLOYMENT: (deployment: string) => `/deployments/${deployment}`,
  DEPLOYMENT_CONFIG: (deployment: string) => `/deployments/${deployment}/config`,
  /** Fills a declared deployment with more of its files. */
  DEPLOYMENT_FILES: (deployment: string) => `/deployments/${deployment}/files`,
  DOMAINS: '/domains',
  DOMAIN: (domain: string) => `/domains/${domain}`,
  DOMAIN_VERIFY: (domain: string) => `/domains/${domain}/verify`,
  DOMAIN_DNS: (domain: string) => `/domains/${domain}/dns`,
  DOMAIN_RECORDS: (domain: string) => `/domains/${domain}/records`,
  DOMAIN_SHARE: (domain: string) => `/domains/${domain}/share`,
  DOMAIN_PROPAGATION: (domain: string) => `/domains/${domain}/propagation`,
  DOMAINS_VALIDATE: '/domains/validate',
  TOKENS: '/tokens',
  TOKEN: (token: string) => `/tokens/${token}`,
  ACCOUNT: '/account',
  ACCOUNT_KEY: '/account/key',
  ACCOUNT_CLAIM: '/account/claim',
  ACTIVITIES: '/activities',
  LABELS: '/labels',
  LIMITS: '/limits',
  PLANS: '/plans',
  PING: '/ping',
  SETUP: '/setup',
  /**
   * The single-page question, asked without deploying. A deploy that sends
   * {@link DEPLOY_FIELDS.SPA} `true` is asked it at its declaration, so
   * a client never needs this path to get the routing config: it answers the
   * clients that predate the field, which ask here and write the config
   * themselves.
   */
  SPA_CHECK: '/spa-check',
  UPLOAD: '/upload',
} as const;

/**
 * The deploy request's multipart field names: the other half of the wire
 * surface beside {@link API_PATHS}. These are the names the API reads from a
 * multipart body on `POST /deployments` and the first-party `/upload`.
 *
 * Declared once because the body has two independent WRITERS — the SDK's
 * body builder, and the n8n community node's hand-rolled
 * client (which cannot import this under n8n Cloud's zero-dependency rule,
 * and fences its restated copy instead) — and until this export every writer
 * restated the strings the API parses, with nothing comparing them.
 *
 * `FILES` carries one entry per file (the API reads it with `getAll`); every
 * other field is single. Flags are serialized as the literal string
 * `'true'`; the `@internal` ones belong to first-party surfaces only.
 */
export const DEPLOY_FIELDS = {
  /** One entry per file — read with `getAll`. */
  FILES: 'files[]',
  /**
   * JSON array of {@link ManifestEntry}, one per file of the deployment: its
   * declaration. Optional; a request without one is the whole deployment.
   */
  MANIFEST: 'manifest',
  /** JSON array of label strings. */
  LABELS: 'labels',
  /** The deploying surface's {@link DeploymentVia} member. */
  VIA: 'via',
  /** Plaintext password — the API hashes it server-side. */
  PASSWORD: 'password',
  /**
   * Requested lifetime in SECONDS — a duration, never an instant. The API
   * computes and stores the expiry, so the wire carries no client clock.
   * See {@link validateTtl}.
   */
  TTL: 'ttl',
  /** @internal Server-processing flag — first-party `/upload` only. */
  BUILD: 'build',
  /** @internal Server-processing flag — first-party `/upload` only. */
  PRERENDER: 'prerender',
  /**
   * Whether the platform asks the single-page question of the deployment's
   * files: `true` asks, and `false` or absence does not, so a request that
   * names nothing is never given a config it did not ask for. Asked, when the
   * root `index.html` is an empty application shell and no `ship.json` is
   * shipped, the platform adds the routing config that serves every path from
   * `index.html`. The question is asked of the `index.html` the asking request
   * carries. A client sends `true` unless
   * {@link DeploymentUploadOptions.spaDetect} is `false`: the option and the
   * field are two names for two layers. The name and its `true` are the ones
   * production's console has always sent; the field is read on both endpoints
   * and by a deploy split across several requests.
   */
  SPA: 'spa',
  /**
   * @internal The build settings, first-party `/upload` only and meaningful
   * only with `BUILD`: the command to run instead of the manifest's build
   * script, and the folder the site lands in. See {@link BUILD_SETTINGS}.
   */
  BUILD_COMMAND: 'buildCommand',
  /** @internal See {@link DEPLOY_FIELDS.BUILD_COMMAND}. */
  OUTPUT_DIR: 'outputDir',
  /** @internal Captcha proof, `web/www`'s public uploader only. */
  CAPTCHA: 'captcha',
} as const;

/**
 * One file of a deployment's declaration ({@link DEPLOY_FIELDS.MANIFEST}).
 * The wire shape both ends share and nothing more: the API owns what makes a
 * manifest valid, and a client builds one from files it has already checked.
 */
export interface ManifestEntry {
  /** The deploy path, relative to the deployment root, no leading slash. */
  path: string;
  /** The file's size in bytes. */
  size: number;
  /** The MD5 of the file's bytes, 32 lowercase hex characters. */
  md5: string;
}

/**
 * The JSON deploy body's file grammar: the OTHER body both deploy doors
 * accept, beside the multipart one {@link DEPLOY_FIELDS} names. A JSON caller
 * sends `{ files: [{ path, content, encoding? }] }`, and this is the whole
 * of what one entry may say: three field names, two encodings, one default.
 *
 * Declared once because the grammar has three independent holders that the
 * wire forces to restate it: the API's zod schema (the original), the hosted
 * MCP's tool input, and the n8n community node, which cannot import this
 * under n8n Cloud's zero-dependency rule and fences its copy against this
 * object instead. Each had its own literal table until 2.24.0; the last two
 * types convoys walked without minting the owner, which is exactly the drift
 * the No-Fourth-Category Law's deferral clause names.
 *
 * `content` is the file's bytes as text: raw for `utf-8` (the default, and
 * the right choice for HTML, CSS, JS, JSON and SVG), base64 for binary.
 */
export const DEPLOY_FILE_GRAMMAR = {
  /** Relative path within the site, no leading slash. */
  PATH: 'path',
  /** The file's bytes, as text in the entry's encoding. */
  CONTENT: 'content',
  /** Optional; one of {@link DEPLOY_FILE_GRAMMAR.ENCODINGS}. */
  ENCODING: 'encoding',
  /** What an entry that names no encoding means. */
  DEFAULT_ENCODING: 'utf-8',
  /** The closed set. `utf-8` is raw text; `base64` is for binary only. */
  ENCODINGS: ['utf-8', 'base64'],
} as const;

/** One of the two encodings a JSON deploy entry may name. */
export type DeployFileEncoding = (typeof DEPLOY_FILE_GRAMMAR.ENCODINGS)[number];

/**
 * One file entry of a JSON deploy, in the grammar above. The wire shape the
 * API parses and the hosted MCP's tool input decodes; `encoding` absent means
 * {@link DEPLOY_FILE_GRAMMAR.DEFAULT_ENCODING}.
 */
export interface DeployFileSpec {
  path: string;
  content: string;
  encoding?: DeployFileEncoding;
}

// =============================================================================
// ERROR SYSTEM
// =============================================================================

/**
 * All possible error types in the ShipStatic platform.
 *
 * Developer-friendly key names map to stable wire-format string values.
 * Both the value and the type are exported under the same name so callers
 * can use `ErrorType.Validation` (value comparison) and `: ErrorType` (type
 * annotation) without ceremony — matching the pattern other status objects
 * (`DeploymentStatus`, `DomainStatus`, `AccountPlan`, `AuthMethod`) follow.
 */
export const ErrorType = {
  /**
   * Validation failed. Input shape is wrong.
   *
   * Carries 400 when an API judged it — including a client-side pre-check of a
   * rule the server enforces too, which keeps the error identical wherever it
   * was caught. **Statusless** when a client rejects something no API judges,
   * such as a CLI's own command grammar: `status` is documented "(API
   * contexts)" on `ErrorResponse`, so there is none to report.
   */
  Validation: 'validation_failed',
  /** Resource not found (404). */
  NotFound: 'not_found',
  /** Authenticated but not allowed (403). User lacks permission for this action. */
  Forbidden: 'forbidden',
  /** Rate limit exceeded (429). */
  RateLimit: 'rate_limit_exceeded',
  /** Authentication required or failed (401). Missing/invalid credentials. */
  Authentication: 'authentication_failed',
  /** Business rule violation. Catch-all for 4xx state-rule errors that aren't more specific. */
  Business: 'business_logic_error',
  /** API server error (500). Generic server-side fault. */
  Api: 'internal_server_error',
  /**
   * The platform is closed for maintenance (503). A deliberate operator
   * state, not a fault — nothing errored; the API is refusing work on
   * purpose, and deployed sites keep serving throughout.
   *
   * Distinct from `Api` at 503, which the platform already uses for a
   * dependency that failed. A consumer has to tell
   * "we closed the door" from "something broke": the two get opposite words
   * and opposite retry behaviour.
   */
  Maintenance: 'maintenance',
  /**
   * The project could not be built as submitted (422). The platform ran the
   * caller's own instructions, the dependency install and then the build
   * script, and they failed. So the verdict is the caller's: deterministic,
   * not worth a retry, and answered with the evidence. `details` is a
   * `BuildFailureDetails`, and the message is the one sentence the builder
   * authored for the person who will fix the project.
   *
   * Distinct from `Api` at 500, which is what the platform answers when it
   * could not RUN the build at all (the sandbox failed to start, a host
   * fault). A consumer has to tell "your project cannot be built" from "we
   * could not build it": the two get opposite words, opposite retry
   * behaviour, and only the second pages an operator.
   */
  Build: 'build_failed',
  /** Network/connection error. Client-side only — set by HTTP clients on fetch failure; never produced server-side. */
  Network: 'network_error',
  /**
   * A deadline expired before the exchange completed. Client-side only — set
   * by HTTP clients when a timeout signal fires; never produced server-side.
   *
   * A member of the NETWORK category rather than a sibling of it:
   * `isNetworkError()` answers "nothing was exchanged", which is true of a
   * deadline exactly as it is of a refused connection, so every consumer that
   * retries, declines to report, or declines to relay a wire message on that
   * category is already right about a timeout. The distinct TYPE exists for
   * the one decision the category cannot make — what to SAY. "Check your
   * internet connection" is the wrong sentence for a five-minute deploy
   * ceiling, and a surface can only tell the two apart by type.
   *
   * The same relationship every comparable SDK ships:
   * `APIConnectionTimeoutError extends APIConnectionError`.
   */
  Timeout: 'timeout_error',
  /** Operation was cancelled. Client-side only — set on `AbortSignal` abort; never produced server-side. */
  Cancelled: 'operation_cancelled',
  /** File operation error. Client-side only — set by SDK during local file processing; never produced server-side. */
  File: 'file_error',
  /** Configuration error. Client-side only — set by SDK during config parsing/validation; never produced server-side. */
  Config: 'config_error',
} as const;

export type ErrorType = (typeof ErrorType)[keyof typeof ErrorType];

/**
 * Error types that originate exclusively on the client (HTTP clients, SDK
 * file processing, local config parsing). These never appear on the wire
 * from the server, so `fromHttpResponse` will not trust them even if a
 * misbehaving server claims one in `body.error`.
 */
const CLIENT_ONLY_ERROR_TYPES = /* @__PURE__ */ new Set<string>([
  ErrorType.Network,
  ErrorType.Timeout,
  ErrorType.Cancelled,
  ErrorType.File,
  ErrorType.Config,
]);

/**
 * Categorizes error types for the `isClientError` / `isNetworkError` /
 * `isAuthError` helpers. Each `Set` is typed against the wider `ErrorType`
 * union so `.has(error.type)` accepts any value from the union.
 */
const ERROR_CATEGORIES = {
  /**
   * Client-attributable types. Exhaustive over the 4xx-carrying types, and
   * over the statusless ones too — those are raised locally and have no
   * status for `isClientError`'s second arm to read, so omitting one makes it
   * read as a server fault. The rule is the membership test: every type in
   * `CLIENT_ONLY_ERROR_TYPES` except the two `isNetworkError` owns belongs
   * here.
   *
   * `Cancelled` was missing until 2026-07-29, which is exactly that failure:
   * a caller who aborted their own deploy was told "server error: please try
   * again" — the CLI's fallback for everything this set does not claim.
   *
   * `Timeout` is deliberately NOT here, and it is the sharper case, because
   * it is the one client-only type that is not the client's fault: the
   * caller set a ceiling, but what exhausted it was the network or the
   * server. Reading it as client-attributable would say the caller erred,
   * and it would silently disarm every consumer whose retry predicate
   * declines `isClientError()` — a deadline is precisely the failure worth
   * a second attempt.
   */
  client: new Set<ErrorType>([
    ErrorType.Build,
    ErrorType.Business,
    ErrorType.Cancelled,
    ErrorType.Config,
    ErrorType.File,
    ErrorType.Forbidden,
    ErrorType.NotFound,
    ErrorType.RateLimit,
    ErrorType.Validation,
  ]),
  /**
   * The exchange never happened. Two types, one category: a refused
   * connection and an expired deadline differ in what a surface should SAY
   * and in nothing else a consumer decides on — both are retryable, neither
   * carries a wire message to relay, neither is worth reporting as an
   * incident. See `ErrorType.Timeout` for why the type is distinct anyway.
   */
  network: new Set<ErrorType>([ErrorType.Network, ErrorType.Timeout]),
  auth: new Set<ErrorType>([ErrorType.Authentication]),
} as const;

/**
 * Error types the server can legitimately produce on the wire. Used by
 * `ShipError.fromHttpResponse` to validate the body's `error` field before
 * trusting it as `ShipError.type`. Derived by exclusion from
 * `CLIENT_ONLY_ERROR_TYPES` so adding a new server-producible type to
 * `ErrorType` is automatically picked up.
 */
const SERVER_PRODUCIBLE_ERROR_TYPES = /* @__PURE__ */ (() =>
  new Set<string>(Object.values(ErrorType).filter((t) => !CLIENT_ONLY_ERROR_TYPES.has(t))))();

/**
 * Ceiling on a message adopted from a **non-JSON** error body — a foreign
 * responder's, never this platform's. Generous for the plain-text one-liners
 * intermediaries actually send (`error code: 1015`), far below a document.
 * Our own messages are never measured against it: a JSON body is the API's
 * contract, and truncating a long validation message would be the bug.
 */
const MAX_FOREIGN_MESSAGE_LENGTH = 200;

/**
 * Did the runtime say the exchange never completed?
 *
 * Clients branch on the TYPE, never on message strings, so a misclassified
 * transport failure is a lie every consumer inherits — and the one that costs
 * most: `Api` claims a server answered when nothing was exchanged, and a
 * retrying caller will not retry it.
 *
 * **Every row below is a transcript, not a belief.** Captured 2026-08-12
 * against real runtimes — Node and Bun by direct run, the three engines by a
 * one-off playwright probe, workerd through miniflare. The capture scripts are
 * in `tests/errors.test.ts`, "runtime failure shapes".
 *
 * | runtime          | connection refused / DNS failure                     | malformed URL                                    |
 * |------------------|------------------------------------------------------|--------------------------------------------------|
 * | Node 22 / undici | `TypeError: fetch failed`                             | `TypeError: Failed to parse URL from …`          |
 * | Bun 1.3.14       | `Error` `code:'ConnectionRefused'`                    | `TypeError` `code:'ERR_INVALID_URL'`             |
 * | Chromium 151     | `TypeError: Failed to fetch`                          | `TypeError: …Failed to parse URL from …`         |
 * | Firefox 153      | `TypeError: NetworkError when attempting to fetch …`  | `TypeError: … is not a valid URL.`               |
 * | WebKit 26.5      | `TypeError: Load failed`                              | `TypeError: URL is not valid or contains user …` |
 * | workerd          | `Error: Network connection lost.` (DNS: `internal error; reference = …`) | `TypeError: Invalid URL: …`   |
 *
 * Reading that table gives the rule, and it is the INVERSE of the obvious one.
 * The transport class is unbounded — every OS, TLS and DNS failure any engine
 * will ever name — while the class fetch raises for its own ARGUMENTS is
 * small, and every runtime names the URL when it complains about one. So the
 * bounded side is the one worth testing, and the residual risk points the safe
 * way: an unrecognised sentence lands on `Network`, which says only that
 * nothing was exchanged.
 *
 * That inversion is what fixes **WebKit**, whose `Load failed` carries no code
 * and no "fetch", and which every browser-SDK and `@shipstatic/drop` user on
 * Safari was hitting as `Api`. It also makes the six runtimes AGREE about a
 * malformed URL, which they did not before: the previous rule tested the
 * message for "fetch", and Chromium's and Firefox's URL complaints both
 * contain it, so the same mistake was `Network` on three engines and `Api` on
 * three.
 *
 * **workerd is the recorded gap.** It rejects with a plain `Error`, no code
 * and no shared sentence — and its two failure modes produce two unrelated
 * ones — so nothing here can classify it and it lands on `Api`. Left alone
 * rather than patched with a dialect string: the one consumer running ship in
 * that runtime (`cloudflare/mcp`) reaches the API through a service BINDING,
 * which is in-process and does not produce transport rejections at all.
 *
 * **The `TokenProvider` case stopped being a trade when clients gained
 * retries.** A caller's provider that throws a coded error is typed `Network`
 * here, which was recorded as "both are wrong for it; `Network` is the cheaper
 * wrong" — written when the classification decided only what a surface would
 * SAY. It now also decides whether the call is retried, and that turns the
 * cheaper wrong into the right answer: a `TokenProvider` is where minting and
 * refresh live, so the common one is an OAuth refresh over the network, and a
 * transient failure there is precisely what another attempt repairs.
 *
 * The residual cost is a deterministic provider fault — a genuinely missing
 * keychain entry — invoking the provider three times over a few hundred
 * milliseconds before failing with the same error. No request leaves the
 * process on any of them. That is the cheap direction of a bet whose other
 * side is a refused deploy, and suppressing it would need a way to mark
 * credential faults non-retryable: machinery with one holder, refused by the
 * estate's stopping rule. Provider failures that carry no code are `Api` and
 * are not retried at all, and a provider yielding nothing is `Authentication`
 * by the fail-closed invariant, which is likewise terminal.
 */
function isTransportFailure(cause: Error): boolean {
  const code = (cause as { code?: unknown }).code;

  // Bun is the one runtime that puts a CODE on an argument error, so it is
  // excluded before the code arm can claim it.
  if (code === 'ERR_INVALID_URL') return false;

  // A string `code` is a runtime naming a transport-level failure. An
  // allowlist of codes was written first and rejected — the TLS row alone
  // would mean enumerating BoringSSL's certificate table, and a code nobody
  // guessed is precisely the bug this closes. A `DOMException`'s code is a
  // NUMBER, so aborts and timeouts never reach here.
  if (typeof code === 'string') return true;

  // WHATWG has fetch reject with a TypeError for BOTH halves — network error
  // and argument error — so among TypeErrors the URL is the discriminator.
  if (cause instanceof TypeError) return !/\burl\b/i.test(cause.message);

  // Anything else — an ordinary JS fault, or workerd — is not evidence.
  return false;
}

/**
 * Standard error response format used everywhere
 */
export interface ErrorResponse {
  /** Error type identifier */
  error: ErrorType;
  /** Human-readable error message */
  message: string;
  /** HTTP status code (API contexts) */
  status?: number;
  /** Optional additional error details. Untyped by design — narrow at the read site. */
  details?: unknown;
}

/**
 * `details` of an `ErrorType.Build` error: the evidence behind the verdict.
 *
 * Named, like {@link PlanChangeRefusalDetails}, because a surface reads it:
 * `ErrorResponse.details` stays `unknown`, and a shape a client narrows to is
 * owned here rather than restated at its read site. The sentence in
 * `message` says what went wrong; the log is how the person fixing the
 * project sees where. A surface that builds shows both, the log as a block
 * rather than as prose.
 */
export interface BuildFailureDetails {
  /**
   * The tail of the build's own output, install and build script alike, as
   * the builder wrote it. Bounded by the builder, so a consumer need not cap
   * it again.
   */
  log: string;
}

/** What of an error's `details` crosses the wire: everything but `internal`. */
function wireDetails(type: ErrorType, details: unknown): unknown {
  if (typeof details !== 'object' || details === null || !('internal' in details)) return details;
  if (type === ErrorType.Authentication) return undefined;
  const { internal: _internal, ...rest } = details as Record<string, unknown>;
  return Object.keys(rest).length > 0 ? rest : undefined;
}

/**
 * Simple unified error class for both API and SDK.
 *
 * **A cause is the standard `Error.cause`, never a field of `details`.**
 * `details` is wire data: `toResponse()` carries it, so the CLI's `--json`
 * prints it, and a runtime's error there serializes as `{}` or as its errno
 * fields, a path on disk included. `Error.cause` is where every runtime prints
 * a cause and where no serializer reaches. The three factories that can be
 * handed one (`network`, `timeout`, `file`) take it as their third argument.
 */
export class ShipError extends Error {
  constructor(
    public readonly type: ErrorType,
    message: string,
    public readonly status?: number,
    public readonly details?: unknown,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ShipError';
  }

  /**
   * Convert to wire format.
   *
   * `internal` is the reserved word for the server's own diagnostics, and no
   * wire carries it: a `details.internal` key is dropped, with every other
   * key kept. An Authentication error tagged with it carries no details at
   * all (see {@link ShipError.authentication}).
   */
  toResponse(): ErrorResponse {
    return {
      error: this.type,
      message: this.message,
      status: this.status,
      details: wireDetails(this.type, this.details),
    };
  }

  /**
   * Construct a `ShipError` from an HTTP error response.
   *
   * Best-effort body parse for `{ message, error?, details? }`. Message
   * resolution: `body.message` → `body.error` → `"<operationName> failed with
   * status <N>"`.
   *
   * Type resolution: trusts `body.error` when it's a known server-producible
   * `ErrorType` (preserves the wire's intent — server's
   * `ShipError.validation(...)` round-trips back to `ErrorType.Validation`
   * on the client). Falls back to status-derived (401 → Authentication,
   * 403 → Forbidden, 429 → RateLimit, else → Api) for non-API responses
   * (CDN errors, intermediaries) or malformed bodies. Client-only types
   * (`Network`, `Timeout`, `Cancelled`, `File`, `Config`) are filtered out of the
   * trusted set — a misbehaving server claiming one of those is ignored.
   *
   * `operationName` (e.g. `"Get account"`) is used to compose the fallback
   * message. Defaults to `"Request"`. Same convention as `fromFetchError`.
   *
   * Async because it reads the response body. Returns rather than throws so
   * callers can compose; most will `throw await ShipError.fromHttpResponse(...)`.
   */
  static async fromHttpResponse(response: Response, operationName?: string): Promise<ShipError> {
    let message: string | undefined;
    let details: unknown;
    let bodyType: ErrorType | undefined;

    try {
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const json: unknown = await response.json();
        if (json && typeof json === 'object') {
          const obj = json as Record<string, unknown>;
          if (typeof obj.message === 'string') message = obj.message;
          else if (typeof obj.error === 'string') message = obj.error;
          details = obj.details;
          if (typeof obj.error === 'string' && SERVER_PRODUCIBLE_ERROR_TYPES.has(obj.error)) {
            bodyType = obj.error as ErrorType;
          }
        }
      } else {
        // A non-JSON body did not come from this platform — every API error
        // is `ErrorResponse` JSON — so it is an intermediary's output, and
        // the two kinds it produces need opposite treatment. A CDN's plain
        // `error code: 1015` is the most useful thing there is to say. A
        // proxy's HTML error page is a *document*, not a message: adopting it
        // verbatim made a misconfigured `apiUrl` print 2,059 characters of
        // markup as the error. Trust it only when it reads as a message.
        const text = (await response.text()).trim();
        if (text && !text.startsWith('<') && text.length <= MAX_FOREIGN_MESSAGE_LENGTH) {
          message = text;
        }
      }
    } catch {
      // Body unreadable; fall through to operationName-derived message.
    }

    // Rate-limit (and 503) timing rides the `Retry-After` HEADER, which a
    // body-only reader would drop. Lift it into `details` as seconds so
    // consumers can back off from the typed error alone, without keeping the
    // raw Response around. Body-carried fields are preserved and win.
    const retryAfterHeader = response.headers.get('retry-after');
    if (retryAfterHeader !== null) {
      const value = retryAfterHeader.trim();
      const seconds = /^\d+$/.test(value)
        ? Number(value)
        : Math.ceil((Date.parse(value) - Date.now()) / 1000);
      if (Number.isFinite(seconds) && seconds >= 0) {
        const existing =
          details && typeof details === 'object' ? (details as Record<string, unknown>) : {};
        if (existing.retryAfter === undefined) {
          details = { ...existing, retryAfter: seconds };
        }
      }
    }

    message = message || `${operationName || 'Request'} failed with status ${response.status}`;

    const type =
      bodyType ??
      (response.status === 401
        ? ErrorType.Authentication
        : response.status === 403
          ? ErrorType.Forbidden
          : response.status === 429
            ? ErrorType.RateLimit
            : ErrorType.Api);

    return new ShipError(type, message, response.status, details);
  }

  /**
   * Construct a `ShipError` from an error caught around a `fetch()` call.
   *
   * The mirror of `fromHttpResponse` for the *other* side of the HTTP error
   * story — the network layer failing (offline, CORS, abort) rather than the
   * server returning a non-OK response.
   *
   * Routing:
   * - Already a `ShipError` → returned as-is (caller's intent preserved)
   * - `AbortError` → `ShipError.cancelled(...)` — someone stopped it on purpose
   * - `TimeoutError` → `ShipError.timeout(...)` — a deadline expired; the
   *   message names the timeout, and the type is in the network CATEGORY
   *   because nothing was exchanged
   * - `NotReadableError`, on the rejection or as its cause → `ShipError.file(...)`:
   *   a file in the request body changed or went away, so no retry can help
   * - A transport failure → `ShipError.network(...)` — see `isTransportFailure`
   *   for what each runtime offers as evidence
   * - Any other `Error` → `ShipError(Api, ...)` (no HTTP status — fetch never reached the server)
   * - Anything else (string, undefined, etc.) → `ShipError(Api, ...)`
   *
   * **Abort and timeout are read from `name` BEFORE any `instanceof Error`
   * gate.** A `DOMException` satisfies that gate in every runtime measured
   * (Node, Bun, Chromium, Firefox, WebKit, workerd — all six), but the
   * inheritance is a comparatively recent spec change and this classification
   * has no reason to depend on it: `name` is where the meaning lives, and
   * reading it first costs nothing. The suite plants a non-`Error`
   * `DOMException` shape to hold the arm, since no runtime on the table
   * produces one.
   *
   * A caller's own `AbortSignal.timeout()` is the reachable source of
   * `TimeoutError` — and the two are NOT interchangeable per runtime: WebKit
   * reports a fired `AbortSignal.timeout()` as `AbortError`, so on Safari a
   * deadline is indistinguishable from a cancellation and lands on
   * `Cancelled`. Recorded rather than worked around; `Cancelled` is honest
   * there, since the caller's signal is what stopped it.
   *
   * The optional `operationName` is composed into the message for context:
   * `"Get account was cancelled"`, `"Get account failed: ..."`. Defaults to
   * `"Request"` when omitted.
   */
  static fromFetchError(cause: unknown, operationName?: string): ShipError {
    if (isShipError(cause)) return cause;

    const op = operationName || 'Request';

    // Read by NAME, ahead of the Error gate — see the note above.
    const name = (cause as { name?: unknown } | null | undefined)?.name;
    if (name === 'AbortError') {
      return ShipError.cancelled(`${op} was cancelled`);
    }
    if (name === 'TimeoutError') {
      // A deadline: not a fault, not a cancellation, and — since it has its
      // own type — no longer merely "network". Nothing was exchanged, which
      // is what keeps it in the network CATEGORY and therefore retryable; the
      // type is what lets a surface say "timed out" instead of sending
      // someone to check their Wi-Fi. The runtime's own sentence is dropped
      // rather than relayed: "The operation was aborted due to timeout" is
      // the mechanism, not the news.
      return ShipError.timeout(`${op} timed out`, undefined, { cause });
    }

    // A file the request was sending could no longer be read: it changed or
    // went away after it was picked. The runtime says so by name, on the
    // rejection or as its cause (Node rejects `fetch failed` with it beneath).
    // Read ahead of the transport arm, which would claim it and have the
    // caller send the same unreadable file again. The rejection is the
    // error's cause, as on every arm that reads one.
    const reason = (cause as { cause?: { name?: unknown } } | null | undefined)?.cause?.name;
    if (name === 'NotReadableError' || reason === 'NotReadableError') {
      return ShipError.file(
        'A file changed while it was being uploaded. Deploy again.',
        undefined,
        { cause },
      );
    }

    if (cause instanceof Error) {
      if (isTransportFailure(cause)) {
        return ShipError.network(`${op} failed: ${cause.message}`, undefined, { cause });
      }
      return new ShipError(ErrorType.Api, `${op} failed: ${cause.message}`);
    }

    return new ShipError(ErrorType.Api, `${op} failed: Unknown error`);
  }

  // Factory methods. Uniform shape `(message, details?)` with two principled
  // exceptions: `notFound` composes its message from (resource, id?), and
  // `business` / `api` accept an optional status because they're the
  // multi-status fallbacks. `network`, `timeout` and `file` take a third
  // argument, the standard `ErrorOptions`, for the cause (see the class).

  static validation(message: string, details?: unknown): ShipError {
    return new ShipError(ErrorType.Validation, message, 400, details);
  }

  static notFound(resource: string, id?: string): ShipError {
    const message = id ? `${resource} ${id} not found` : `${resource} not found`;
    return new ShipError(ErrorType.NotFound, message, 404);
  }

  static forbidden(message: string, details?: unknown): ShipError {
    return new ShipError(ErrorType.Forbidden, message, 403, details);
  }

  static rateLimit(message: string = 'Too many requests', details?: unknown): ShipError {
    return new ShipError(ErrorType.RateLimit, message, 429, details);
  }

  /**
   * Construct an Authentication (401) error.
   *
   * **Telemetry pattern — `details: { internal: '<tag>' }`.** `internal` is
   * reserved for the server's own diagnostics on every error, and
   * `toResponse()` never serializes it. On an auth error carrying it
   * (e.g. `{ internal: 'session_invalid' }`), `toResponse()` serializes no
   * `details` at all. This keeps the wire response a clean "Authentication
   * failed" while preserving granular server-side telemetry (which
   * strategy/check failed) for logs and tests.
   *
   * Do not put client-visible info under `internal`.
   */
  static authentication(message: string = 'Authentication required', details?: unknown): ShipError {
    return new ShipError(ErrorType.Authentication, message, 401, details);
  }

  static business(message: string, status: number = 400, details?: unknown): ShipError {
    return new ShipError(ErrorType.Business, message, status, details);
  }

  static network(message: string, details?: unknown, options?: ErrorOptions): ShipError {
    return new ShipError(ErrorType.Network, message, undefined, details, options);
  }

  /**
   * A deadline expired before the exchange completed.
   *
   * Statusless like its four client-only siblings: no exchange completed, so
   * there is no HTTP status to report. `isNetworkError()` is true — see
   * `ErrorType.Timeout` for why the category is shared and the type is not.
   */
  static timeout(message: string, details?: unknown, options?: ErrorOptions): ShipError {
    return new ShipError(ErrorType.Timeout, message, undefined, details, options);
  }

  static cancelled(message: string, details?: unknown): ShipError {
    return new ShipError(ErrorType.Cancelled, message, undefined, details);
  }

  static file(message: string, details?: unknown, options?: ErrorOptions): ShipError {
    return new ShipError(ErrorType.File, message, undefined, details, options);
  }

  static config(message: string, details?: unknown): ShipError {
    return new ShipError(ErrorType.Config, message, undefined, details);
  }

  static api(message: string, status: number = 500, details?: unknown): ShipError {
    return new ShipError(ErrorType.Api, message, status, details);
  }

  /**
   * The platform is closed for maintenance (503).
   *
   * `message` is REQUIRED and has no default here. The API is the only
   * producer of that sentence, and a default in this file would be a second
   * owner of one fact (CLAUDE.md, "Validation: format vs policy", on when a
   * fact earns an owner). It is also the first factory whose status is fixed
   * rather than defaulted: a maintenance refusal is 503 or it is not this error
   * (`build` is the second, on the same reasoning).
   */
  static maintenance(message: string, details?: unknown): ShipError {
    return new ShipError(ErrorType.Maintenance, message, 503, details);
  }

  /**
   * The project could not be built as submitted (422).
   *
   * The second factory with a FIXED status, on Maintenance's reasoning: a
   * build verdict is 422 or it is not this error. `message` is the builder's
   * own sentence, relayed rather than rewritten, since the builder is the
   * throw site and the only party that knows why; `details` carries the log
   * (`BuildFailureDetails`), which is required for the same reason a verdict
   * without evidence is an opinion.
   */
  static build(message: string, details: BuildFailureDetails): ShipError {
    return new ShipError(ErrorType.Build, message, 422, details);
  }

  // Semantic-category guards. For specific-type checks, use
  // `error.type === ErrorType.X` directly or the generic `isType(t)`.

  /**
   * The caller is at fault — by HTTP's own definition of a 4xx, or by a type
   * that is client-attributable without ever having a status (`Config`,
   * `File`, raised locally by the SDK).
   *
   * Both arms are load-bearing, because type and status are independent
   * axes. `fromHttpResponse` trusts `body.error` only when it names a
   * server-producible type; a non-OK response without one is status-derived,
   * so a CDN 404 or any intermediary error arrives as `Api` — a server-fault
   * *type* carrying a client *status*. Judging by type alone would report it
   * as a platform failure and bury the server's own message.
   */
  isClientError(): boolean {
    if (ERROR_CATEGORIES.client.has(this.type)) return true;
    return this.status !== undefined && this.status >= 400 && this.status < 500;
  }

  isNetworkError(): boolean {
    return ERROR_CATEGORIES.network.has(this.type);
  }

  isAuthError(): boolean {
    return ERROR_CATEGORIES.auth.has(this.type);
  }

  isType(errorType: ErrorType): boolean {
    return this.type === errorType;
  }
}

/**
 * Type guard to check if an unknown value is a ShipError.
 *
 * Uses structural checking instead of instanceof to handle module duplication
 * in bundled applications where multiple copies of the ShipError class may exist.
 *
 * @example
 * if (isShipError(error)) {
 *   console.log(error.status, error.message);
 * }
 */
export function isShipError(error: unknown): error is ShipError {
  return (
    error !== null &&
    typeof error === 'object' &&
    'name' in error &&
    error.name === 'ShipError' &&
    'status' in error
  );
}

// =============================================================================
// PLATFORM LIMITS
// =============================================================================

/**
 * What the platform will refuse, returned by the `/limits` endpoint.
 *
 * The SDK fetches this once on first API call to drive client-side validation
 * that mirrors what the API would enforce server-side. The caps vary by
 * account plan; the blocklist does not.
 *
 * These are the *platform's* posted rules for the current account — server
 * truth delivered at runtime, never hard-coded on the client. That is the
 * whole point of the shape: a rule the server owns and may change reaches the
 * client as data, so a pinned client cannot enforce a policy the platform has
 * moved on from (`npm/types/CLAUDE.md`, "Validation: format vs policy").
 *
 * A report: it answers a question and carries only the answer (`CLAUDE.md`,
 * "A report answers a question").
 */
export interface PlatformLimits {
  /** Maximum size in bytes for a single file. */
  maxFileSize: number;
  /** Maximum number of files in a single deployment. */
  maxFilesCount: number;
  /** Maximum total size in bytes across all files in a deployment. */
  maxTotalSize: number;
  /**
   * Lowercase extensions, without the dot, that the platform refuses to host
   * (`exe`, `dmg`, …). Owned and evolved by the API — see
   * `cloudflare/api/src/lib/blocklist.ts`.
   *
   * **Optional, and the absence is load-bearing.** An API deployed before this
   * field existed sends nothing, so a client MUST read absence as "no
   * client-side check" rather than as an empty policy. The hint fails open,
   * the boundary fails closed: the server refuses the file either way, and a
   * client that guessed would only ever be wrong in the direction that refuses
   * a file the platform accepts.
   *
   * The optionality follows the additive-evolution law and retires with its
   * reason: once every environment serves the field, it hardens to required at
   * the entity's next natural break, and the clients' fail-open spellings
   * retire with it (tracked in root `backlog.md`).
   */
  readonly blockedExtensions?: readonly string[];
  /**
   * The way forward past each limit, in the API's own words, for the account
   * that asked: `"Upgrade to Pro for more."` where a sold plan allows more,
   * `"Please contact support if you need more."` where none does. The API
   * writes it with the same function its own refusals use, so a client that
   * refuses a file before uploading it appends this sentence to its refusal
   * verbatim and says exactly what the server would have said. Which plans
   * exist, which are sold and what an account's grant raises are the server's
   * to know; a client never learns a plan name from this field, only a
   * sentence. An anonymous caller is answered the free plan's sentence, as it
   * is the free plan's numbers.
   *
   * **Optional, and the absence is load-bearing**, as `blockedExtensions`
   * above: an API deployed before this field existed sends nothing, and a
   * client then appends nothing. It hardens to required at the entity's next
   * natural break, with the blocklist.
   */
  readonly suggestions?: Readonly<Record<PlatformLimitKey, string>>;
}

/** The three request limits, named as `PlatformLimits` names them. */
export type PlatformLimitKey = 'maxFileSize' | 'maxFilesCount' | 'maxTotalSize';

// =============================================================================
// EXTENSION MATCHING
// =============================================================================

/**
 * The rule for reading a file's extension: lowercase, after the last dot of
 * the last path segment. `null` when there is no extension to read.
 *
 * A leading dot names the file rather than its type, so `.gitignore` and
 * `.htaccess` have no extension — but `.env.exe` has `exe`.
 *
 * Segment-aware on purpose: the callers pass deploy PATHS, not basenames, and
 * a naive `lastIndexOf('.')` over `dir.v1/README` reads the extension
 * `v1/README` — safe only by accident, since no entry in a real blocklist
 * contains a slash, which is the kind of correctness nobody should have to
 * re-derive.
 *
 * **Private, and the reason is the asymmetry rather than any hazard.** Nothing
 * outside this file reads it: `isBlockedExtension` is the only question anyone
 * asks, and the API's refusal names the FILE, not its extension. Exporting a
 * pure function is harmless, which is exactly the argument that talks a
 * published package into surface it has not earned — and the costs do not
 * match, since adding an export later is free under the additive law while
 * removing one is a major. So it stays private until a caller exists. Its
 * behaviour is fenced through `isBlockedExtension`, which is where it is
 * observable.
 *
 * (`WEB_FILE_EXTENSIONS` above is private for a different reason — publishing
 * it would invite a wrong question. Both are private; only one is a hazard.)
 *
 * @example
 * fileExtension('virus.exe')          // 'exe'
 * fileExtension('assets/style.CSS')   // 'css'
 * fileExtension('dir.v1/README')      // null
 * fileExtension('.gitignore')         // null
 * fileExtension('file.')              // null
 */
function fileExtension(filename: string): string | null {
  const basename = filename.replace(/\\/g, '/').split('/').pop() ?? '';
  const dotIndex = basename.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === basename.length - 1) return null;
  return basename.slice(dotIndex + 1).toLowerCase();
}

/**
 * Whether a file is one the platform refuses to host.
 *
 * **The list is not this package's, and that separation is the point.** What
 * counts as a blocked extension is hosting POLICY — it evolves, it is enforced
 * at one security boundary, and `virus.exe` is a perfectly well-formed
 * filename that breaks nothing about the upload→serve round-trip. So the API
 * owns the list (`cloudflare/api/src/lib/blocklist.ts`) and delivers it as
 * `PlatformLimits.blockedExtensions`; a client passes what it was given.
 *
 * What lives here is the MATCHING RULE, and it earns its place by the
 * constellation law's own test. The list's drift is loud in both directions —
 * a stale client uploads a file the API refuses by name, on the first try.
 * A second *matcher* drifts SILENTLY in the one direction that matters: a
 * client stricter than the server refuses a legal file without the server ever
 * being asked, and no error names it. Two holders, silent drift, one owner.
 *
 * The `blocked` collection is required rather than defaulted: this predicate
 * guards a security boundary in the API, and a defaulted-empty argument there
 * would block nothing while reading as though it did. Callers holding a
 * possibly-absent wire field spell the fail-open themselves.
 *
 * @example
 * isBlockedExtension('virus.exe', ['exe'])   // true
 * isBlockedExtension('virus.EXE', ['exe'])   // true — case-insensitive
 * isBlockedExtension('style.css', ['exe'])   // false
 * isBlockedExtension('README', ['exe'])      // false — no extension
 */
export function isBlockedExtension(
  filename: string,
  blocked: ReadonlySet<string> | readonly string[],
): boolean {
  const ext = fileExtension(filename);
  if (ext === null) return false;
  return Array.isArray(blocked) ? blocked.includes(ext) : (blocked as ReadonlySet<string>).has(ext);
}

// =============================================================================
// PICKER ACCEPT HINT
// =============================================================================

/**
 * The extensions a browser file picker offers by default, grouped by role.
 *
 * Private on purpose: the only published form is `WEB_FILE_ACCEPT`, the
 * attribute value itself. A published set would invite a call site to ask it
 * whether a file is allowed — which is the one thing this list must never
 * answer. See `WEB_FILE_ACCEPT`.
 *
 * Extensionless files (`LICENSE`, most `.well-known` entries) are inexpressible
 * in `accept`, and reach a deployment by folder pick, ZIP, or drag-and-drop.
 */
const WEB_FILE_EXTENSIONS = [
  // Markup & documents
  'html',
  'htm',
  'xhtml',
  'xml',
  'txt',
  'md',
  'markdown',
  'pdf',
  'csv',
  // Data & config
  'json',
  'jsonc',
  'webmanifest',
  'map',
  'toml',
  'yaml',
  'yml',
  'rss',
  'atom',
  // Styles
  'css',
  'scss',
  'sass',
  'less',
  // Scripts & modules
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'wasm',
  'vue',
  'svelte',
  // Images
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'avif',
  'svg',
  'ico',
  'bmp',
  'tif',
  'tiff',
  'heic',
  'heif',
  // Fonts
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
  // Audio
  'mp3',
  'wav',
  'ogg',
  'oga',
  'opus',
  'm4a',
  'aac',
  'flac',
  'weba',
  // Video
  'mp4',
  'webm',
  'ogv',
  'mov',
  'm4v',
  'avi',
  // 3D models
  'glb',
  'gltf',
  'usdz',
  // Text tracks
  'vtt',
  'srt',
  // Archive — a whole site in one file
  'zip',
] as const;

/**
 * The `accept` attribute value for a browser file picker offering web files.
 *
 * **This is a hint, never a rule.** The API's blocklist is the platform's gate
 * and the only thing that decides what may be hosted; this constant decides
 * what a *file dialog* shows first. The two are not two halves of one policy,
 * and this one must never be consulted to accept or reject a file.
 *
 * The distinction is structural, not stylistic. `accept` can express only an
 * allowlist, while the platform's rule is a blocklist — so this list is
 * necessarily *narrower* than what the platform hosts, and reading it as
 * authority would reject files the platform serves happily. It is also not
 * enforcement in the browser's own terms: every file dialog offers an
 * all-files escape, and **drag-and-drop ignores `accept` entirely**. The
 * dropzone and the picker must reach the same verdict on the same files, and
 * they do — because the verdict is `validateFiles`, downstream of both.
 *
 * The invariant that matters — the picker must never offer a file the platform
 * will refuse — is fenced where the authority lives, in the API's own suite
 * (`cloudflare/api/tests/lib/blocklist.test.ts`), which reads this published
 * string and holds it against the list it owns. It sat here until the
 * blocklist became the API's, and moving it was the price of that: a fence
 * belongs with whichever side can change and break it.
 */
export const WEB_FILE_ACCEPT: string = /* @__PURE__ */ (() =>
  WEB_FILE_EXTENSIONS.map((ext) => `.${ext}`).join(','))();

// =============================================================================
// FILENAME CHARACTER VALIDATION
// =============================================================================

/**
 * Characters that are unsafe in filenames for static hosting.
 *
 * Blocks only characters that genuinely break the upload→serve round-trip:
 * - # ? %        URL round-trip breakers (fragment, query, encoding ambiguity)
 * - \            Path separator confusion (upload splits on backslash)
 * - < > "        XSS vectors with zero legitimate use in filenames
 * - \x00-\x1f \x7f  Control characters (header injection, display corruption)
 *
 * Everything else is allowed — browser percent-encodes, Worker decodes, R2 matches.
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: blocking control characters is this regex's purpose
export const UNSAFE_FILENAME_CHARS = /[\x00-\x1f\x7f#?%\\<>"]/;

/**
 * Check if a filename contains unsafe characters.
 *
 * @example
 * hasUnsafeChars('saved_resource(1).html')  // false — parentheses are safe
 * hasUnsafeChars('page[slug].js')           // false — brackets are safe
 * hasUnsafeChars('file#anchor.html')        // true  — # breaks URL resolution
 * hasUnsafeChars('file<tag>.html')          // true  — < is an XSS vector
 */
export function hasUnsafeChars(filename: string): boolean {
  return UNSAFE_FILENAME_CHARS.test(filename);
}

// =============================================================================
// UNBUILT PROJECT MARKERS
// =============================================================================

/**
 * Path segment names that indicate an unbuilt project was uploaded instead of build output.
 * Used for early detection in CLI, browser, and server validation.
 */
export const UNBUILT_PROJECT_MARKERS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'node_modules',
  'package.json',
]);

/**
 * Check if a file path contains an unbuilt project marker.
 *
 * @example
 * hasUnbuiltMarker('node_modules/react/index.js')  // true
 * hasUnbuiltMarker('package.json')                  // true
 * hasUnbuiltMarker('dist/index.html')               // false
 */
export function hasUnbuiltMarker(filePath: string): boolean {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  return segments.some((s) => UNBUILT_PROJECT_MARKERS.has(s));
}

// =============================================================================
// DEPLOY RULES
// =============================================================================

/**
 * The page a deployment serves at `/`. Every deployment has one at its root:
 * ShipStatic publishes websites, and a website starts at its home page.
 * Beside {@link DEPLOYMENT_CONFIG_FILENAME}, the other file that sets a
 * deployment up.
 */
export const DEPLOYMENT_INDEX_FILENAME = 'index.html';

/**
 * Max path bytes, counted in UTF-8. The budget is the longest key a path can
 * have, `<deployment>/.ship/<path>`, within R2's 1,024-byte key cap: the
 * deployment and its slash take up to 22 bytes and `.ship/` six more, which
 * leaves 996.
 */
export const MAX_PATH_BYTES = 996;

/**
 * A deploy path as the deployment stores it: ONE leading slash names the same
 * path, so it is dropped. Every rule and every store compares paths in this
 * form, so `index.html` and `/index.html` are one file wherever they are
 * judged. Two leading slashes are not one, so `//index.html` is left as it is
 * and {@link isDeployablePath} refuses its empty segment. That makes the
 * function idempotent: a path canonical once is canonical however many times
 * a boundary asks again, so every judge and every store sees one identity.
 */
export function canonicalDeployPath(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? path.slice(1) : path;
}

/**
 * What a deployment is told when it names one path twice: two files where
 * the deployment holds one. The deploy rules say it, and so does the API's
 * intake, which refuses the repeat before it can index the files by path.
 */
export function namedTwice(path: string): string {
  return `The file ${path} appears twice.`;
}

/**
 * Whether a path has a hidden segment: a non-empty segment that starts with a
 * dot, a root-level `.well-known` excepted (RFC 8615). Empty segments are
 * skipped, the way the platform's serving workers read a request path, so a
 * stored key and a request path are judged by one rule. It is the structural
 * half of {@link isDeployablePath}: no file can be deployed at a hidden path,
 * and no visitor can fetch one, which is why the platform keeps its own files
 * under a deployment at hidden paths.
 */
export function isHiddenPath(path: string): boolean {
  return path
    .split('/')
    .filter((segment) => segment !== '')
    .some(
      (segment, index) => segment.startsWith('.') && !(segment === '.well-known' && index === 0),
    );
}

/**
 * Whether a deploy path can be served as it is: within {@link MAX_PATH_BYTES},
 * with no empty segment, none over 255 characters, and no hidden segment
 * ({@link isHiddenPath}). The serving worker refuses to serve a hidden segment, so a
 * file at one could never be reached. Read in its canonical form
 * ({@link canonicalDeployPath}).
 */
export function isDeployablePath(path: string): boolean {
  const normalized = canonicalDeployPath(path);
  if (new TextEncoder().encode(normalized).length > MAX_PATH_BYTES) return false;
  const wellFormed = normalized
    .split('/')
    .every((segment) => segment !== '' && segment.length <= 255);
  return wellFormed && !isHiddenPath(normalized);
}

/**
 * Whether a file name can make the upload-to-serve round trip, and if not, the
 * sentence that says why, naming the file. Only what genuinely breaks it is
 * refused: characters that break a URL or open an XSS vector
 * ({@link hasUnsafeChars}), a leading or trailing space, a trailing dot, and
 * a reserved system name. A `..` segment is a segment starting with a dot,
 * which {@link isDeployablePath} refuses, so `report..final.pdf` is a name.
 */
export function validateFileName(filename: string): { valid: boolean; reason?: string } {
  const refuse = (why: string) => ({ valid: false, reason: `File name "${filename}" ${why}.` });
  if (filename.trim() === '') return { valid: false, reason: 'A file has no name.' };
  if (hasUnsafeChars(filename)) return refuse('contains unsafe characters');
  if (filename.startsWith(' ') || filename.endsWith(' ')) {
    return refuse('cannot start or end with spaces');
  }
  if (filename.endsWith('.')) return refuse('cannot end with dots');
  const name = filename.split('/').pop() || filename;
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i.test(name)) {
    return refuse('uses a reserved system name');
  }
  return { valid: true };
}

/** A file a deployment was sent: the path it would be served at, and its size in bytes. */
export interface DeployEntry {
  readonly path: string;
  readonly size: number;
}

/**
 * Whether a file sent to a deployment is published. An empty one is not: no
 * deployment stores an empty file, so it is left out rather than refused, by
 * every judge and every store alike. The rules about the deployment as a whole
 * still see it, which is how an empty `index.html` is told apart from a
 * missing one.
 */
export function isPublishedFile(file: { readonly size: number }): boolean {
  return file.size > 0;
}

/** One file a deployment is judged on, and the deployment so far. */
export interface DeployRuleFile {
  /** The path the file is served at. */
  readonly path: string;
  /** Its size in bytes. */
  readonly size: number;
  /** The bytes of the files judged so far, this one INCLUDED: the total rule's subject. */
  readonly totalSize: number;
}

/** A rule: what breaks it, and the one sentence that says so. */
export interface DeployRule<Input> {
  /** Stable identity, for reading a refusal in a test. */
  readonly name: string;
  readonly broken: (input: Input, limits: PlatformLimits) => boolean;
  readonly sentence: (input: Input, limits: PlatformLimits) => string;
}

/**
 * A limit's sentence, followed by the way forward the API delivered for that
 * limit ({@link PlatformLimits.suggestions}), verbatim. The API writes it with
 * the function its own plans answer to, so a refusal ends the same way
 * wherever it is made, and no client learns what a plan is.
 */
function withSuggestion(sentence: string, limits: PlatformLimits, key: PlatformLimitKey): string {
  const suggestion = limits.suggestions?.[key];
  return suggestion ? `${sentence} ${suggestion}` : sentence;
}

/**
 * Every rule each file of a deployment is held to, in the order they apply:
 * a file that breaks two reports the first, because fixing it may fix the
 * other. Every sentence names its file once and is complete on its own, so
 * every surface shows it as it is.
 *
 * The API judges a deployment by these rules at its declaration, and every
 * client judges its files by them before sending a byte, so a refusal reads
 * the same wherever it is made. Read through {@link deployRefusal}, or
 * {@link firstBrokenRule} and {@link brokenSetRule} where a caller judges a
 * deployment as it walks it.
 */
export const FILE_RULES: readonly DeployRule<DeployRuleFile>[] = [
  {
    name: 'name',
    broken: ({ path }) => !validateFileName(path).valid,
    sentence: ({ path }) => validateFileName(path).reason ?? `File name "${path}" is not allowed.`,
  },
  {
    // The list is the platform's, delivered through `/limits`. Absent means
    // no check here, never an empty policy: the API holds the list.
    name: 'extension',
    broken: ({ path }, limits) => isBlockedExtension(path, limits.blockedExtensions ?? []),
    sentence: ({ path }) => `File "${path}" has an extension that is not allowed.`,
  },
  {
    name: 'project',
    broken: ({ path }) => hasUnbuiltMarker(path),
    sentence: ({ path }) =>
      `File "${path}" belongs to a project that isn't built yet. Build it, then publish the folder the build makes, like dist.`,
  },
  {
    name: 'path',
    broken: ({ path }) => !isDeployablePath(path),
    sentence: ({ path }) =>
      `File "${path}" can't be published: a folder or file name in its path starts with a dot, is empty, or is too long.`,
  },
  {
    name: 'fileSize',
    broken: ({ size }, limits) => size > limits.maxFileSize,
    sentence: ({ path }, limits) =>
      withSuggestion(
        `File "${path}" is too large. Maximum ${formatFileSize(limits.maxFileSize)} allowed.`,
        limits,
        'maxFileSize',
      ),
  },
  {
    name: 'totalSize',
    broken: ({ totalSize }, limits) => totalSize > limits.maxTotalSize,
    sentence: ({ totalSize }, limits) =>
      withSuggestion(
        `Files add up to ${formatFileSize(totalSize)}. Maximum ${formatFileSize(limits.maxTotalSize)} allowed.`,
        limits,
        'maxTotalSize',
      ),
  },
];

/** Whether a path names an HTML page, the kind of file a site's main page is. */
function isPagePath(path: string): boolean {
  return /\.html?$/i.test(path);
}

/**
 * What to do about a missing home page, read from what the files show, so
 * the refusal names the step that fits: the folder that holds the site when
 * it sits one folder down (the site published from the folder above its
 * build), the page to rename when there are pages but none is the home page
 * (a single `report.html`), and the small page to add when there is no page
 * at all (an image or a PDF published on its own, measured as the most
 * common case).
 */
function missingIndexAdvice(paths: readonly string[]): string {
  const folder = nestedIndexFolder(paths);
  if (folder) return `There's one in ${folder}/. If that's your site, publish that folder instead.`;
  if (paths.some(isPagePath)) {
    return `If one of your pages is the main one, put it at the top and name it ${DEPLOYMENT_INDEX_FILENAME}.`;
  }
  return `To publish a file on its own, like an image or a PDF, add a small ${DEPLOYMENT_INDEX_FILENAME} that links to it.`;
}

/**
 * Where the home page is, when it is one folder down: the shallowest nested
 * `index.html`, if exactly one folder holds it. A site deployed from the
 * folder above its build is the common way to miss the root, so the refusal
 * names the folder to publish instead.
 */
function nestedIndexFolder(paths: readonly string[]): string | undefined {
  const suffix = `/${DEPLOYMENT_INDEX_FILENAME}`;
  const depth = (path: string) => path.split('/').length;
  const nested = paths.filter((path) => path.endsWith(suffix));
  if (nested.length === 0) return undefined;
  const shallowest = Math.min(...nested.map(depth));
  const top = nested.filter((path) => depth(path) === shallowest);
  return top.length === 1 ? top[0]?.slice(0, -suffix.length) : undefined;
}

/** The paths a deployment publishes, out of the files it was sent, in their canonical form. */
function publishedPaths(files: readonly DeployEntry[]): string[] {
  return files.filter(isPublishedFile).map((file) => canonicalDeployPath(file.path));
}

/** The first path the files name twice, empty files included, or `undefined`. */
function repeatedPath(files: readonly DeployEntry[]): string | undefined {
  const seen = new Set<string>();
  for (const { path } of files) {
    const canonical = canonicalDeployPath(path);
    if (seen.has(canonical)) return canonical;
    seen.add(canonical);
  }
  return undefined;
}

/**
 * The rules asked of the deployment as a whole, after every file has passed
 * {@link FILE_RULES}: it has files, it names each path once, it has not more
 * than the plan allows, and it has a home page at its root. They read the
 * files as SENT, an empty one included, and count only what is published
 * ({@link isPublishedFile}), so the home-page rule can say an `index.html` is
 * empty rather than missing. Paths compare in their canonical form
 * ({@link canonicalDeployPath}). These name no one file, so a surface that
 * lists refusals per file files them under the deployment.
 */
export const SET_RULES: readonly DeployRule<readonly DeployEntry[]>[] = [
  {
    name: 'files',
    broken: (files) => publishedPaths(files).length === 0,
    sentence: () => 'There are no files to publish.',
  },
  {
    name: 'unique',
    broken: (files) => repeatedPath(files) !== undefined,
    sentence: (files) => namedTwice(repeatedPath(files) ?? ''),
  },
  {
    name: 'filesCount',
    broken: (files, limits) => publishedPaths(files).length > limits.maxFilesCount,
    sentence: (files, limits) =>
      withSuggestion(
        `Too many files (${publishedPaths(files).length}). Maximum ${limits.maxFilesCount} files allowed.`,
        limits,
        'maxFilesCount',
      ),
  },
  {
    name: 'index',
    broken: (files) => !publishedPaths(files).includes(DEPLOYMENT_INDEX_FILENAME),
    sentence: (files) => {
      if (files.some((file) => canonicalDeployPath(file.path) === DEPLOYMENT_INDEX_FILENAME)) {
        return `The ${DEPLOYMENT_INDEX_FILENAME} at the top of your site is empty. It's the page visitors see first, so it needs content.`;
      }
      return `There's no ${DEPLOYMENT_INDEX_FILENAME} at the top of your site. It's the page visitors see first, so your site needs one. ${missingIndexAdvice(publishedPaths(files))}`;
    },
  },
];

/** The first rule a file breaks, or `undefined`. */
export function firstBrokenRule(
  file: DeployRuleFile,
  limits: PlatformLimits,
): DeployRule<DeployRuleFile> | undefined {
  return FILE_RULES.find((rule) => rule.broken(file, limits));
}

/** The first rule the deployment as a whole breaks, or `undefined`. */
export function brokenSetRule(
  files: readonly DeployEntry[],
  limits: PlatformLimits,
): DeployRule<readonly DeployEntry[]> | undefined {
  return SET_RULES.find((rule) => rule.broken(files, limits));
}

/**
 * Why a deployment of these files is refused, as the one sentence a person
 * reads, or `undefined` when every rule holds: each published file in order
 * against {@link FILE_RULES}, then the whole against {@link SET_RULES}. Pass
 * the files as sent, empty ones included: an empty file is left out of the
 * per-file rules and the totals, never refused.
 */
export function deployRefusal(
  files: readonly DeployEntry[],
  limits: PlatformLimits,
): string | undefined {
  let totalSize = 0;
  for (const { path, size } of files.filter(isPublishedFile)) {
    totalSize += size;
    const file = { path, size, totalSize };
    const rule = firstBrokenRule(file, limits);
    if (rule) return rule.sentence(file, limits);
  }
  return brokenSetRule(files, limits)?.sentence(files, limits);
}

// =============================================================================
// COMMON RESPONSE PATTERNS
// =============================================================================

/**
 * `GET /ping` — a report of the server clock.
 *
 * Liveness is the STATUS CODE's answer, not a field's: a 200 means reachable,
 * and any other outcome throws before a body is read. So the body carries the
 * one thing a status code cannot — the server's own clock, which is what lets a
 * client detect skew against a token expiry. It read `{ success: true,
 * timestamp? }` until 2026-07-29, where `success` was a literal constant in the
 * route (zero bits, and the platform's own named anti-pattern) while the field
 * that IS the payload was optional. See {@link DeploymentDeleteResponse} for
 * the law, and `tests/response-shapes.test.ts` for the fence that holds it.
 */
export interface PingResponse {
  /** Server time in unix seconds — the one wire unit for timestamps. */
  readonly timestamp: number;
}

// =============================================================================
// CREDENTIAL SHAPES
// =============================================================================
// The one address for credential vocabulary: where human identity lives
// (AUTH_BASE_PATH), how a request is authorized (AuthMethod), the shapes
// that distinguish populations on the wire (API_KEY, DEPLOY_TOKEN,
// OAUTH_TOKEN, CALLER), the two halves of the one Bearer slot
// (readBearerValue reads it, classifyToken/TokenKind dispatch on what came
// out), and the delegated-access scopes (OAuthScope).
//
// THE SHAPE LAW, in three clauses, over the `Authorization: Bearer` slot's
// three populations below. The deployment claim code is the API's own
// (`AUTH.CLAIM`, server-side: the API mints it and the API validates it, so
// it has one holder and stays there) and shares only clause 1 — it is the
// platform's one deliberately BARE secret, because it never enters the
// Bearer slot: minted into one URL, consumed by one endpoint's one field,
// its context names it and a prefix would restate its route.
// `tests/validation-constants.test.ts` holds the clauses over this file's
// populations; the API's suite holds its own.
//
//  1. ONE ENTROPY STANDARD. Every minted secret is `HEX_LENGTH` hex characters
//     — one width for the whole platform, so "how long is a credential" has a
//     single answer rather than one per population. Generators read the width
//     from the population's own constant, so a minted value and an accepted
//     value cannot differ.
//
//  2. EVERY BEARER POPULATION IS NAMED BY ITS PREFIX. A credential says what
//     it is before anything parses it — which is what lets `classifyToken`
//     below dispatch three populations sharing one `Authorization: Bearer`
//     slot, and what lets a value found in a log, a support ticket or a
//     pasted URL be recognised and revoked on sight. The OAuth access token
//     was this clause's one standing exception until 2026-08-14 — the
//     authorization server it was born on had no mint hook to give it a
//     prefix, and its successor does.
//
//  3. NO PREFIX IS A PREFIX OF ANOTHER. This is what makes the dispatch
//     order-independent, and it is the reason the populations are named on
//     different axes (`ship-` for the product, `deploy-` for the capability)
//     rather than sharing a stem. A `ship-` / `ship-deploy-` pair
//     reads tidier and is a trap: every deploy token would also match the
//     API-key branch, leaving correctness resting on the order of two `if`s.

/**
 * Where human identity is mounted on the API host. The API mounts Better
 * Auth at this path (sign-in, sign-out, session reads, admin impersonation)
 * and the web console's auth client posts to it — shared here so the two
 * halves of the auth pair agree by construction, the same way both sides
 * already share the credential prefixes below.
 */
export const AUTH_BASE_PATH = '/auth';

/**
 * How a request (or recorded activity) was authorized.
 *
 * Client populations: `SESSION` (first-party cookie), `API_KEY` (`ship-`
 * key), `TOKEN` (`deploy-` deploy token), `AGENT` (anonymous, no credential:
 * public deploys are granted the public-account identity per request),
 * `OAUTH` (delegated access token). The one server population:
 * `SYSTEM` (scheduled/background jobs). Webhook receipt is deliberately not
 * a population: a signed delivery is verified, never authorized — it acts
 * as no one and audits as no one.
 */
export const AuthMethod = {
  SESSION: 'session',
  API_KEY: 'apiKey',
  TOKEN: 'token',
  AGENT: 'agent',
  OAUTH: 'oauth',
  SYSTEM: 'system',
} as const;

export type AuthMethodType = (typeof AuthMethod)[keyof typeof AuthMethod];

/**
 * Shape constants for API keys (`ship-{32 hex chars}`).
 * Single source of truth used by validation utilities and auth middleware.
 */
export const API_KEY = {
  /** Prefix that identifies an API key. */
  PREFIX: 'ship-',
  /** Number of hex characters following the prefix. */
  HEX_LENGTH: 32,
  /** Total length of an API key including prefix (`PREFIX.length + HEX_LENGTH = 37`). */
  TOTAL_LENGTH: 37,
  /** Number of trailing characters used to display a redacted hint (e.g. last 4). */
  HINT_LENGTH: 4,
} as const;

/**
 * Shape constants for deploy tokens (`deploy-{32 hex chars}`).
 * Single source of truth used by validation utilities and auth middleware.
 *
 * Deliberately the same width as `API_KEY`: both are minted by one generator
 * and classified by prefix alone, so a length that differed between them
 * would be a second thing to know about a credential whose prefix already
 * says what it is.
 */
export const DEPLOY_TOKEN = {
  /** Prefix that identifies a deploy token. */
  PREFIX: 'deploy-',
  /** Number of hex characters following the prefix. */
  HEX_LENGTH: 32,
  /** Total length of a deploy token including prefix (`PREFIX.length + HEX_LENGTH = 39`). */
  TOTAL_LENGTH: 39,
} as const;

/**
 * Shape constants for OAuth access tokens (`oauth-{32 hex chars}`) — the
 * delegated population, minted by the platform's own authorization server
 * for a connected app acting on a user's behalf.
 *
 * Same width as the other two, and for the same reason: one entropy standard
 * across the platform, so "how long is a credential" has one answer.
 *
 * **This population is the access token alone.** Refresh tokens, authorization
 * codes and client secrets are deliberately NOT here and are deliberately not
 * prefixed by this constant: none of them ever enters the `Authorization:
 * Bearer` slot — a refresh token is posted as a form field to the token
 * endpoint, which knows what it is receiving — so `classifyToken` never sees
 * one and a prefix would name a population no dispatcher dispatches. The same
 * reasoning that keeps the deployment claim code bare.
 *
 * **The prefix must be applied at the MINT, never as a display wrapper.** The
 * authorization server hashes what it stores and the API hashes what it is
 * presented, so the prefix has to be inside the hashed string on both sides.
 * A prefix option that prepends AFTER hashing would store a hash of the
 * UNPREFIXED token and silently break the platform's read arm, so the API
 * mints the prefixed token itself.
 */
export const OAUTH_TOKEN = {
  /** Prefix that identifies an OAuth access token. */
  PREFIX: 'oauth-',
  /** Number of hex characters following the prefix. */
  HEX_LENGTH: 32,
  /** Total length including prefix (`PREFIX.length + HEX_LENGTH = 38`). */
  TOTAL_LENGTH: 38,
} as const;

/**
 * Shape constants for caller identifiers (the `X-Caller` instance-identity
 * header — rate-limit bucketing for multi-tenant orchestrators). The API
 * normalizes case and silently ignores malformed values (the header is
 * unauthenticated); clients validate at the boundary via `validateCaller`,
 * so a value the server would drop fails fast instead.
 */
export const CALLER = {
  /** HTTP header name. */
  HEADER: 'X-Caller',
  /** Maximum identifier length. */
  MAX_LENGTH: 128,
  /** Allowed characters: alphanumeric, dot, underscore, hyphen. */
  PATTERN: /^[a-zA-Z0-9._-]+$/,
} as const;

/**
 * The account a session request is about.
 *
 * A person may belong to several accounts, so a request made with a browser
 * session names the one it means, on every request to an account route; the
 * console takes the value from its URL (`/<account>/`). The header names and
 * membership authorizes: the API resolves the person's membership in the
 * account named, answers 404 `details.account: 'unknown'` for an account the
 * person is not in (or one that does not exist), and 400 when a session
 * request names none. Machine credentials never send it, since a key, a
 * deploy token or an OAuth grant already belongs to one account. One owner
 * for the name, since the API's CORS allowlist and every browser transport
 * spell it.
 */
export const ACCOUNT_HEADER = 'X-Account';

/**
 * Token populations distinguishable by shape. The platform carries every
 * client token in one wire slot (`Authorization: Bearer <value>`) and
 * classifies by value, never by a side channel — this is the classifier.
 *
 * `API_KEY`, `DEPLOY_TOKEN` and `OAUTH` *are* `AuthMethod.API_KEY`,
 * `AuthMethod.TOKEN` and `AuthMethod.OAUTH` — the equality is structural, so
 * a classification flows straight into an auth method and the trio can never
 * drift.
 *
 * `OPAQUE` is any other value, and since 2026-08-14 it names NO population:
 * every credential this platform mints for the Bearer slot carries a prefix,
 * so an opaque bearer is a bearer we did not mint. It stays a member rather
 * than becoming a `null` return because a dispatcher with a total codomain
 * reads better than one with an absence in it — and because it is where a
 * future population would land before anyone gave it a shape, which is
 * exactly what the OAuth token itself did until its prefix existed.
 */
export const TokenKind = {
  API_KEY: AuthMethod.API_KEY,
  DEPLOY_TOKEN: AuthMethod.TOKEN,
  OAUTH: AuthMethod.OAUTH,
  OPAQUE: 'opaque',
} as const;

export type TokenKindType = (typeof TokenKind)[keyof typeof TokenKind];

/**
 * Classify a client token by shape. The single dispatch used by both sides
 * of the wire: API auth middleware (which population is this credential?)
 * and SDK validation (which format rules apply before sending?). Sharing it
 * is what guarantees client and server can never disagree on dispatch.
 */
export function classifyToken(token: string): TokenKindType {
  if (token.startsWith(API_KEY.PREFIX)) return TokenKind.API_KEY;
  if (token.startsWith(DEPLOY_TOKEN.PREFIX)) return TokenKind.DEPLOY_TOKEN;
  if (token.startsWith(OAUTH_TOKEN.PREFIX)) return TokenKind.OAUTH;
  return TokenKind.OPAQUE;
}

/** The auth-scheme, lowercased — the form the comparison is made in. */
const BEARER_SCHEME = 'bearer ';

/**
 * Read the credential out of an `Authorization` header value — the step
 * BEFORE `classifyToken`, and the other half of the one wire slot this
 * section owns.
 *
 * Returns the credential's own bytes, or `null` when the header carries a
 * foreign scheme or nothing after the scheme.
 *
 * **The scheme is folded; the credential is not.** RFC 7235 §2.1 makes the
 * auth-scheme case-insensitive, so `bearer`, `Bearer` and `BEARER` are the
 * same header. The value after it is opaque and is compared literally
 * everywhere it is used — `ship-`/`deploy-`/`oauth-` are lowercase hex, and
 * folding them would make a credential match values it is not.
 *
 * **It has an owner rather than a convention** because a case-sensitive
 * scheme test refuses a spec-conformant `bearer ship-…` client, and every
 * reader of the slot folds it here.
 *
 * **ABSENCE is deliberately not this function's business.** A missing header
 * and an unreadable one are different facts, and the callers that care split
 * on them: the API worker's middleware distinguishes `absent` (the only
 * anonymous path) from `unreadable` (a presented credential that is refused),
 * and collapsing the two here would take that distinction away from the layer
 * that needs it. Callers check for the header themselves and pass its value.
 *
 * **Why this lives in the constitution rather than in a worker's `shared/`.**
 * It is the same wire boundary `classifyToken` already owns — one reads the
 * slot, the other dispatches on what came out — and a rule with two holders
 * whose drift is silent earns exactly one owner regardless of what the
 * convoy costs. The estate's recorded refusal to own a `Bearer` CONSTANT
 * stands and is a different thing: that is RFC vocabulary, the same reason
 * this package owns no `"POST"`. A parser is not a spelling.
 */
export function readBearerValue(header: string): string | null {
  if (header.slice(0, BEARER_SCHEME.length).toLowerCase() !== BEARER_SCHEME) return null;
  return header.slice(BEARER_SCHEME.length) || null;
}

/**
 * OAuth scope vocabulary for delegated third-party access tokens.
 * Single source of truth used by the authorization server (advertised in
 * `scopes_supported`), the API's scope-enforcement middleware, and consent UI
 * copy. The standard `offline_access` scope (refresh tokens) is not platform
 * vocabulary and is deliberately absent — the middleware never checks it.
 *
 * Deliberately absent by design: any `tokens:*` scope, `account:write`, or
 * admin scope — a delegated app must never mint credentials, delete the
 * account, or act as admin.
 */
export const OAuthScope = {
  ACCOUNT_READ: 'account:read',
  DEPLOYMENTS_READ: 'deployments:read',
  DEPLOYMENTS_WRITE: 'deployments:write',
  DOMAINS_READ: 'domains:read',
  DOMAINS_WRITE: 'domains:write',
} as const;

export type OAuthScopeType = (typeof OAuthScope)[keyof typeof OAuthScope];

// =============================================================================
// DEPLOYMENT CONFIGURATION CONSTANTS
// =============================================================================

export const DEPLOYMENT_CONFIG_FILENAME = 'ship.json';

/**
 * What a `ship.json` that is not one JSON object is told: one sentence, the
 * SDK's before any upload and the API's at upload, so the fault reads the same
 * wherever it is met. It carries no text of the JSON engine's, which differs
 * between runtimes.
 */
export const SHIP_JSON_SYNTAX_REFUSAL =
  'ship.json must be one JSON object, like {}. Check its commas, quotes and brackets, and remove any comments.';

/**
 * Assert that a ship.json file is *syntactically* loadable. Syntax only —
 * never schema.
 *
 * ship.json is validated and compiled on the server, deliberately: the schema
 * and the compiler evolve, and a client that judged them would reject configs
 * a newer platform accepts. That reasoning bounds what a client may check to
 * the properties which are true of *every* past and future schema:
 *
 *   1. it parses as JSON — JSON syntax is frozen (RFC 8259), so text that
 *      does not parse can never be a valid config;
 *   2. its top level is an object — ship.json is `{ ... }` in every version.
 *
 * Both are monotonic: neither can ever reject something the server would
 * accept. Everything beyond them (field names, types, rule semantics, which
 * keys are permitted) stays server-side, where it can change.
 *
 * The payoff is the common case. Hand-edited JSON fails on a trailing comma,
 * a `//` comment, single quotes, unquoted keys, or smart quotes pasted from
 * documentation — mistakes that otherwise cost a full upload round-trip to
 * discover. A UTF-8 BOM (Windows editors, PowerShell redirects) is stripped
 * before parsing rather than rejected, because the server accepts it too;
 * diverging there would reintroduce exactly the false rejection this
 * function exists to avoid.
 *
 * @throws {ShipError} `ErrorType.Validation`, as every refusal of a
 * deployment's files is, here and from the server.
 */
export function assertShipJsonSyntax(text: string): void {
  const withoutBom = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutBom);
  } catch {
    throw ShipError.validation(SHIP_JSON_SYNTAX_REFUSAL, { filePath: DEPLOYMENT_CONFIG_FILENAME });
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw ShipError.validation(SHIP_JSON_SYNTAX_REFUSAL, { filePath: DEPLOYMENT_CONFIG_FILENAME });
  }
}

// =============================================================================
// VALIDATION UTILITIES
// =============================================================================

/**
 * Shared rule for prefixed credentials: `{PREFIX}{HEX_LENGTH hex chars}`.
 * The regex derives from the shape constants, so the validators can never
 * drift from the shapes `classifyToken` dispatches on.
 */
function validatePrefixedCredential(
  value: string,
  shape: { PREFIX: string; HEX_LENGTH: number; TOTAL_LENGTH: number },
  label: string,
): void {
  if (!value.startsWith(shape.PREFIX)) {
    throw ShipError.validation(`${label} must start with "${shape.PREFIX}"`);
  }

  if (value.length !== shape.TOTAL_LENGTH) {
    throw ShipError.validation(
      `${label} must be ${shape.TOTAL_LENGTH} characters total (${shape.PREFIX} + ${shape.HEX_LENGTH} hex chars)`,
    );
  }

  const hexPart = value.slice(shape.PREFIX.length);
  if (!new RegExp(`^[a-f0-9]{${shape.HEX_LENGTH}}$`, 'i').test(hexPart)) {
    throw ShipError.validation(
      `${label} must contain ${shape.HEX_LENGTH} hexadecimal characters after "${shape.PREFIX}" prefix`,
    );
  }
}

/**
 * Validate API key format
 */
export function validateApiKey(apiKey: string): void {
  validatePrefixedCredential(apiKey, API_KEY, 'API key');
}

/**
 * Validate deploy token format
 */
export function validateDeployToken(deployToken: string): void {
  validatePrefixedCredential(deployToken, DEPLOY_TOKEN, 'Deploy token');
}

/**
 * Validate OAuth access token format
 */
export function validateOAuthToken(oauthToken: string): void {
  validatePrefixedCredential(oauthToken, OAUTH_TOKEN, 'OAuth access token');
}

/**
 * Validate a client token of any population. Classifies by shape and applies
 * the matching format rules: all three prefixed populations are validated
 * strictly; an OPAQUE token only needs to be non-empty.
 *
 * **The OPAQUE arm stays permissive on purpose**, even though the platform no
 * longer mints an unprefixed credential. It is the fallback for a population
 * that does not exist yet, and a client refusing a shape the server would
 * accept is the one failure mode this boundary must never have — the server
 * decides, and it refuses an unrecognised bearer anyway. Unprefixed OAuth
 * tokens from before 2026-08-14 land here and are refused server-side, which
 * is correct: they were revoked by the change, not grandfathered.
 */
export function validateToken(token: string): void {
  switch (classifyToken(token)) {
    case TokenKind.API_KEY:
      validateApiKey(token);
      return;
    case TokenKind.DEPLOY_TOKEN:
      validateDeployToken(token);
      return;
    case TokenKind.OAUTH:
      validateOAuthToken(token);
      return;
    case TokenKind.OPAQUE:
      if (!token) throw ShipError.validation('Token must be a non-empty string');
  }
}

/**
 * Validate a caller identifier against the `CALLER` shape. The server
 * silently ignores malformed values (the header is unauthenticated); clients
 * call this at configuration time so the drop never silently happens.
 */
export function validateCaller(caller: string): void {
  if (!caller || caller.length > CALLER.MAX_LENGTH || !CALLER.PATTERN.test(caller)) {
    throw ShipError.validation(
      `Caller must be 1-${CALLER.MAX_LENGTH} characters: letters, digits, dots, underscores, or hyphens`,
    );
  }
}

/**
 * Validate API URL format
 */
export function validateApiUrl(apiUrl: string): void {
  try {
    const url = new URL(apiUrl);

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw ShipError.validation('API URL must use http:// or https:// protocol');
    }

    if (url.pathname !== '/' && url.pathname !== '') {
      throw ShipError.validation('API URL must not contain a path');
    }

    if (url.search || url.hash) {
      throw ShipError.validation('API URL must not contain query parameters or fragments');
    }
  } catch (error) {
    if (isShipError(error)) {
      throw error;
    }
    throw ShipError.validation('API URL must be a valid URL');
  }
}

/**
 * Check if a string matches the deployment identifier pattern (word-word-alphanumeric7).
 * Example: "happy-cat-abc1234.shipstatic.com"
 */
export function isDeployment(input: string): boolean {
  return /^[a-z]+-[a-z]+-[a-z0-9]{7}(\.[a-z0-9.-]+)?$/i.test(input);
}

/**
 * The envelope a requested lifetime must fit — one word, one grammar, wherever
 * the platform lets a caller choose how long something lives.
 *
 * Two resources wear it: `TokenCreateOptions.ttl` and
 * `DeploymentUploadOptions.ttl`. It lives here rather than on the server by
 * the format-vs-policy rule — a client can decide offline whether a duration
 * is well-formed, and the API rejects the same value the same way. What is
 * NOT here is any per-plan ceiling: no such policy exists, and one delivered
 * speculatively through `/limits` would be an owner for a decision nobody has
 * made.
 */
export const TTL_CONSTRAINTS = {
  /**
   * Shortest requestable lifetime, in seconds. One rather than zero: a
   * deployment that expires the instant it is created is not a shorter lease,
   * it is a deploy that was never live, and `0` is how an unset variable
   * arrives.
   */
  MIN_SECONDS: 1,
  /** Longest requestable lifetime, in seconds — one year. */
  MAX_SECONDS: 365 * 24 * 60 * 60,
} as const;

/**
 * Validate a requested lifetime in SECONDS and return it, or `undefined` when
 * none was asked for.
 *
 * **A duration, never an instant.** The caller says how long; the server owns
 * what time it is and stamps the expiry — so a client's clock, however wrong,
 * cannot shorten or extend a lease. That is the tokens precedent, and it is
 * why this rule measures a count of seconds rather than checking a timestamp
 * against `now`.
 *
 * Fractions are refused rather than rounded: a caller who wrote `1.5` meant
 * something the wire cannot carry, and silently choosing `1` or `2` for them
 * is a decision the platform has no standing to make.
 *
 * Single source of truth shared by the API (the tokens route and the deploy
 * schema), the SDK's request boundary, and the CLI's parser.
 */
export function validateTtl(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw ShipError.validation('TTL must be a number of seconds');
  }
  if (!Number.isInteger(value)) {
    throw ShipError.validation('TTL must be a whole number of seconds');
  }
  if (value < TTL_CONSTRAINTS.MIN_SECONDS || value > TTL_CONSTRAINTS.MAX_SECONDS) {
    throw ShipError.validation(
      `TTL must be between ${TTL_CONSTRAINTS.MIN_SECONDS} and ${TTL_CONSTRAINTS.MAX_SECONDS} seconds`,
    );
  }
  return value;
}

// =============================================================================
// SPA CHECK TYPES
// =============================================================================

/**
 * Request payload for SPA check endpoint
 */
export interface SPACheckRequest {
  /** Array of file paths */
  files: string[];
  /** HTML content of index.html file */
  index: string;
}

/**
 * The `/spa-check` answer: whether the upload is a single-page app, and the
 * one sentence saying why it was or was not detected.
 *
 * `reason` is there so anyone can ask the open route about an upload and
 * read the answer. It is human-readable text under the message authoring law:
 * clients branch on `isSPA`, never on the sentence, so its wording is not a
 * contract.
 */
export interface SPACheckResponse {
  /** Whether the upload is detected as a single-page app */
  isSPA: boolean;
  /** Why it was or was not detected, for a person to read */
  reason: string;
}

// =============================================================================
// STATIC FILE REPRESENTATION
// =============================================================================

/**
 * One file of a deployment, ready to send: where it is served, how large it
 * is, the MD5 of its bytes, and the bytes themselves. What the SDK's file
 * pipeline produces, and what its manifest, its request planner and its
 * request bodies are built from.
 */
export interface StaticFile {
  /** The deploy path, relative to the deployment root, no leading slash. */
  path: string;
  /** The file's size in bytes. */
  size: number;
  /** The MD5 of the file's bytes, 32 lowercase hex characters. */
  md5: string;
  /**
   * The file's bytes, as a `Blob` on every runtime: the `File` a deploy was
   * handed, or for a path the file on disk, which is read only when it is
   * hashed or sent.
   */
  content: Blob;
}

// =============================================================================
// CONSOLE PATHS
// =============================================================================

// The console's path grammar: every console path a server producer emits,
// and the readers that tell those paths apart.
//
// One fact, two holders. The console mounts these paths as routes, and the
// API, its letters and its billing returns emit them as links; a drift
// between the two is a link that 404s with nothing to report it, and no
// fence can reach across the two repositories. So the grammar lives here
// and both import it.
//
// The console's URL names the account: every page inside an account lives
// under `/<account>/`, where `<account>` is the account's id
// (`Account.account`). Every section is also reachable at the root, where
// the console opens it in the account the person entered last (or, for a
// section flagged `owner`, in their own); that bare form is what a producer
// whose subject is a person emits. Outside both sit the doors, which exist
// before an account is known, and the operator partition.

/**
 * The sections of an account, by first segment, each mounted twice by the
 * console: under `/<account>/` and at the root.
 *
 * `owner` marks a section that means the person's OWN account: a bare path
 * into it opens the person's own account rather than the one entered last.
 * A pricing link's `/upgrade/pro` and the published API-key link speak about
 * the reader's plan and key, `/success` is where a purchase lands, and
 * `/billing` is where it is paid for and managed: only an owner buys, and a
 * person owns exactly one account. Modals inside a
 * section carry their own owner rule in the console; this flag is the
 * section's alone.
 */
export const SECTIONS = {
  new: { owner: false },
  deployments: { owner: false },
  domains: { owner: false },
  settings: { owner: false },
  // A claim link (`/claim/<code>`) is mailed and answered without an account,
  // so it opens where `/` opens: the account the person is standing in. The
  // site is kept there. Not an owner section, since a member may keep a
  // site in a team.
  claim: { owner: false },
  upgrade: { owner: true },
  success: { owner: true },
  // The Stripe Customer Portal, opened on arrival: the one way into it, for
  // every Manage billing in the console and for the failed-payment letter.
  billing: { owner: true },
  'api-key': { owner: true },
} as const satisfies Readonly<Record<string, { readonly owner: boolean }>>;

/** A section's first segment. */
export type ConsoleSection = keyof typeof SECTIONS;

/** The pages that exist before an account is known, by first segment. */
const DOOR_SEGMENTS = ['login', 'register', 'logout', 'invitation', 'consent'] as const;
/** A door's first segment. */
export type DoorSegment = (typeof DOOR_SEGMENTS)[number];

/** The operator partition's first segment. */
const ADMIN_SEGMENT = 'admin';

// Sections, doors and the operator partition are disjoint sets of first
// segments: a path's first segment decides which of the three it is, and
// anything that is none of them names an account. A shared name fails the
// build here.
const disjoint: [Extract<ConsoleSection, DoorSegment | typeof ADMIN_SEGMENT>] extends [never]
  ? true
  : never = true;
void disjoint;

/** The two fragments of the settings page a link may name. */
export type SettingsFragment = 'members' | 'api-key';

/**
 * The query markers a Stripe return lands with, each written by a builder
 * below and read by `billingReturnOf`, so neither side spells one.
 */
const BILLING_RETURNS = {
  checkout: ['upgrading', 'true'],
  portal: ['billing', 'returned'],
} as const;
type BillingReturn = keyof typeof BILLING_RETURNS;
const marker = (kind: BillingReturn): string => BILLING_RETURNS[kind].join('=');

/** A link with an optional `?next=`, the console's own return path. */
const withNext = (door: string, next?: string): string =>
  next ? `${door}?next=${encodeURIComponent(next)}` : door;

/**
 * The paths inside one account, or, with no account, the bare form the
 * console opens in the account entered last.
 *
 * ```ts
 * consolePaths(account).domains.connect('www.example.com')
 * // '/<account>/domains/www.example.com/connect'
 * consolePaths().apiKey()
 * // '/api-key'
 * ```
 */
export function consolePaths(account?: string) {
  const base = account ? `/${account}` : '';
  const at = (path: string): string => `${base}${path}`;
  return {
    dashboard: (): string => base || '/',
    newSite: (): string => at('/new'),
    deployments: Object.assign((): string => at('/deployments'), {
      upload: (): string => at('/deployments/upload'),
    }),
    domains: Object.assign((): string => at('/domains'), {
      connect: (domain: string): string => at(`/domains/${domain}/connect`),
      deployment: (domain: string): string => at(`/domains/${domain}/deployment`),
    }),
    settings: (fragment?: SettingsFragment): string =>
      at(fragment ? `/settings#${fragment}` : '/settings'),
    /** The claim of an anonymous deployment into this account; the API mails the bare form. */
    claim: (code: string): string => at(`/claim/${code}`),
    /** Settings, marked as the landing of a Stripe Customer Portal return. */
    settingsAfterBilling: (): string => at(`/settings?${marker('portal')}`),
    upgrade: (plan?: AccountPlanType): string => at(plan ? `/upgrade/${plan}` : '/upgrade'),
    success: (): string => at('/success'),
    /** The success page, marked as the landing of a Stripe Checkout return. */
    successAfterCheckout: (): string => at(`/success?${marker('checkout')}`),
    /** The page that opens this account's Stripe Customer Portal on arrival. */
    billing: (): string => at('/billing'),
    apiKey: (): string => at('/api-key'),
  };
}

/** The builders `consolePaths` returns. */
export type ConsolePaths = ReturnType<typeof consolePaths>;

/** Where a sign-in door's journey goes on: the console path a `?next` carries. */
interface Journey {
  readonly next?: string;
}

/**
 * The login door: `/login`, the journey on its query. `login.link` is the page
 * a sign-in email's link opens, `/login/link/<token>`: the door's object, the
 * link's token, rides the path, and the journey still rides the query.
 */
const login = /* @__PURE__ */ Object.assign(
  ({ next }: Journey = {}): string => withNext('/login', next),
  {
    link: ({ token, next }: Journey & { readonly token: string }): string =>
      withNext(`/login/link/${token}`, next),
  },
);

/**
 * The doors: the pages a PERSON stands on before an account is known, one
 * builder per door segment and named for it: signing in and out, joining an
 * account, granting an app access. A door's object rides its path (the
 * sign-in link's token, the invitation's id), and the journey rides the
 * query, so the three doors a sign-in moves through take it by name. What a
 * person does IN an account is a section (`consolePaths`), the claim among
 * them.
 *
 * ```ts
 * doors.login.link({ token, next: '/claim/abc' })
 * // '/login/link/<token>?next=%2Fclaim%2Fabc'
 * ```
 */
export const doors = {
  login,
  register: ({ next }: Journey = {}): string => withNext('/register', next),
  logout: ({ next }: Journey = {}): string => withNext('/logout', next),
  invitation: (invitation: string): string => `/invitation/${invitation}`,
  consent: (): string => '/consent',
} as const satisfies Record<DoorSegment, (...args: never[]) => string>;

/**
 * Which Stripe return a query string marks: `checkout` for the success page
 * after Checkout, `portal` for settings after the Customer Portal, or null.
 */
export function billingReturnOf(search: string): BillingReturn | null {
  const params = new URLSearchParams(search);
  for (const [kind, [key, value]] of Object.entries(BILLING_RETURNS)) {
    if (params.get(key) === value) return kind as BillingReturn;
  }
  return null;
}

/**
 * Where a path stands in the grammar. Read the way the console's router
 * matches: case-insensitively, ignoring trailing slashes, the query and the
 * fragment.
 */
type Place =
  | { readonly kind: 'door'; readonly door: DoorSegment }
  | { readonly kind: 'admin' }
  | {
      readonly kind: 'account';
      /** The account the path names, or null for the bare form. */
      readonly account: string | null;
      /** The section, `null` for the dashboard or a path no section owns. */
      readonly section: ConsoleSection | null;
    };

const isDoor = (segment: string): segment is DoorSegment =>
  (DOOR_SEGMENTS as readonly string[]).includes(segment);
const isSection = (segment: string): segment is ConsoleSection => Object.hasOwn(SECTIONS, segment);

function placeOf(path: string): Place {
  const pathname = path.split(/[?#]/)[0].toLowerCase();
  const [first = '', second = ''] = pathname.split('/').filter(Boolean);
  if (isDoor(first)) return { kind: 'door', door: first };
  if (first === ADMIN_SEGMENT) return { kind: 'admin' };
  if (first === '' || isSection(first)) {
    return { kind: 'account', account: null, section: first === '' ? null : first };
  }
  return { kind: 'account', account: first, section: isSection(second) ? second : null };
}

/**
 * The account a path names, or null for a door, the operator partition, or
 * the bare form. Any first segment that is not a section, a door or the
 * partition is an account: the grammar has no other reading, and whether
 * the account exists is the server's answer, never the path's.
 */
export function accountOfPath(path: string): string | null {
  const place = placeOf(path);
  return place.kind === 'account' ? place.account : null;
}

/**
 * The door a path names, or null for an account place or the operator
 * partition. Every question about doors reads this one answer: which page is
 * an auth page, which errand a destination carries, what a vendor must not
 * see. `/login/link/<token>` is the login door, as `/invitation/<id>` is the
 * invitation door: a door's object is the rest of its path.
 */
export function doorOf(path: string): DoorSegment | null {
  const place = placeOf(path);
  return place.kind === 'door' ? place.door : null;
}

/**
 * Whether a path names the claim section, in either form: `/claim/:code`, and
 * the same under `/<account>/`. The code is a bearer credential, which is why
 * a reader asks about this section by name: the doors title their visitor by
 * it, and analytics elides it.
 */
export const isClaimPath = (path: string): boolean => {
  const place = placeOf(path);
  return place.kind === 'account' && place.section === 'claim';
};

/**
 * Whether a path names the upgrade section, in either form: `/upgrade`,
 * `/upgrade/:plan`, and the same under `/<account>/`.
 */
export const isUpgradePath = (path: string): boolean => {
  const place = placeOf(path);
  return place.kind === 'account' && place.section === 'upgrade';
};

/** The errand a destination path carries, as the sign-in doors read it. */
export type ConsoleErrand = 'claim' | 'invite' | 'upgrade';

/**
 * The errand a destination path carries, in specificity order: a pricing
 * link is the broadest, and the narrower ones do not normally coexist with
 * it.
 */
export function errandOf(path: string): ConsoleErrand | null {
  if (isClaimPath(path)) return 'claim';
  if (doorOf(path) === 'invitation') return 'invite';
  if (isUpgradePath(path)) return 'upgrade';
  return null;
}

// =============================================================================
// PLATFORM CONSTANTS
// =============================================================================

/** Default API URL if not otherwise configured. */
export const DEFAULT_API = 'https://api.shipstatic.com';

/**
 * The Node SDK's ambient configuration pair — the ONLY environment variables
 * the SDK reads, and therefore the COMPLETE list an embedding host must
 * scrub (per `npm/ship`'s strict-isolation contract, scrubbing is the host's
 * job, not the SDK's). A host that derives its scrub from this object's
 * values — as the VS Code extension's child-process env block does — picks
 * up a grown contract at the next pin bump instead of by remembered prose.
 *
 * Browser builds read no environment at all, and the wrapper-tier variables
 * are deliberately NOT here: `SHIP_PASSWORD` stays the CLI's own operational
 * lever (see `npm/ship/CLAUDE.md`, "CLI-only env vars"), and the origin
 * relabel slot has its own owner beside this object ({@link SHIP_VIA_ENV})
 * because two executables read it and neither reading is the SDK's.
 */
export const SHIP_ENV = {
  /** The one credential slot — any platform token. */
  TOKEN: 'SHIP_TOKEN',
  /** The API endpoint override. */
  API_URL: 'SHIP_API_URL',
} as const;

/**
 * The origin-relabel slot for integrations that wrap a first-party
 * executable as a subprocess. A wrapper composes an argv and an env it does
 * not otherwise reach, so this variable is its one way to name the surface
 * the traffic is really from. Two executables read it through
 * {@link normalizeVia}: the `ship` CLI (default `cli`; the GitHub Action
 * sets `git`) and the stdio MCP bin (default `mcp`; only Gemini extension
 * installs older than plugin 3.1 set it, to `gmn`). In-process SDK consumers pass the programmatic
 * `via` option instead: same destination, different mechanism.
 *
 * Deliberately not a member of {@link SHIP_ENV}, which is the SDK's ambient
 * contract; the SDK never reads this. The name earned an owner the day the
 * stdio bin became its second reader: one spelling, two executables, and a
 * misspelling on either side drops attribution silently.
 */
export const SHIP_VIA_ENV = 'SHIP_VIA';

/**
 * Where a human creates an API key: the console deep link quoted by every
 * surface that teaches authentication (the CLI's config wizard, the VS Code
 * and n8n listings, the n8n rate-limit hint and credential copy). The bare
 * form of the path, which the console opens in the reader's own account.
 *
 * Production-branded by design: published artifacts name the product, never
 * an environment (root `CLAUDE.md`, "Environment-Aware URLs").
 *
 * Computed inside a function marked pure, so a bundle that never reads it
 * drops it, and `consolePaths` with it: the platform's frozen serving worker imports
 * this package and must not carry the console's path grammar. A plain
 * template here would keep the call, since a bundler cannot prove
 * `consolePaths()` free of side effects.
 */
export const MY_API_KEY_URL = /* @__PURE__ */ (() =>
  `https://my.shipstatic.com${consolePaths().apiKey()}`)();

/**
 * How long an anonymous deployment is promised, counted from its birth.
 *
 * The lifetime of the public tier, and one fact with several readers. The
 * instant this long after a deployment's birth names the day it is promised
 * through ({@link publicDeploymentExpiry}), and a claim code lives exactly as
 * long as its deployment: a live site with a dead claim link is a coherence
 * bug, so the two are one lease rather than two that agree. Both MCP
 * transports quote the duration in prose an agent reads, and derive it from
 * here rather than writing it out.
 *
 * Seconds, spelled in the name: this platform has both second- and
 * millisecond-valued durations, and the pair is only safe when each says which
 * it is.
 */
export const PUBLIC_DEPLOYMENT_TTL_SECONDS = 3 * 24 * 60 * 60;

const DAY_SECONDS = 24 * 60 * 60;

/**
 * How long after a date ends in UTC it has ended Anywhere on Earth (UTC-12),
 * the last place a calendar day is still going.
 */
const ANYWHERE_ON_EARTH_SECONDS = 12 * 60 * 60;

/**
 * When an anonymous deployment born at `created` expires, in unix seconds.
 *
 * A public lease is a whole day, never an instant inside one: the UTC date
 * {@link PUBLIC_DEPLOYMENT_TTL_SECONDS} after the birth is the deployment's
 * last day, and the lease ends when that date has ended Anywhere on Earth. So
 * one date is true for every reader: a link sent from London works through
 * that whole day in Tokyo and in San Francisco. The lease is the lifetime
 * plus 12 to 36 hours.
 *
 * The API stamps `expires` with this, and {@link formatLastDay} reads the
 * date back from it.
 */
export function publicDeploymentExpiry(created: number): number {
  const promised = created + PUBLIC_DEPLOYMENT_TTL_SECONDS;
  return promised - (promised % DAY_SECONDS) + DAY_SECONDS + ANYWHERE_ON_EARTH_SECONDS;
}

/**
 * How long a build may take, start to finish: installing, building and
 * prerendering together.
 *
 * The platform reaches its build service through a proxy that ends a request
 * after 125 seconds of silence, and only an Enterprise plan can change that,
 * so a build answers inside this limit or is refused with a sentence that
 * names it. One number with several readers: the API waits a little longer
 * than it before giving up, the SDK waits for the upload plus it, the build
 * service enforces it (its `config.env`, held to this by `builds/check.sh`),
 * and the docs state it in minutes (held by `scripts/check-doc-limits.sh`).
 *
 * The day builds are sold by plan, this moves to `/limits`, where a plan's
 * numbers are delivered.
 */
export const BUILD_TIME_LIMIT_SECONDS = 120;

// =============================================================================
// TIME REMAINING
// =============================================================================

/**
 * A span of time in words: `"3 days"`, `"5 hours"`, `"45 minutes"`.
 *
 * Minutes under two hours, hours under two days, and days beyond, each rounded
 * to the nearest. The unit changes exactly where the larger one rounds to two,
 * so the number never jumps as time passes (119 minutes, then 2 hours), and
 * the two vaguest things a rounded clock can say, "1 hour" and "1 day", are
 * never said. Rounding rather than truncating is what lets a deployment made a
 * second ago read the lifetime it was given: "3 days", not "2 days". Days are
 * the largest unit because nobody counts a deadline in weeks, and a month has
 * no fixed length.
 *
 * A span that rounds to no minutes at all, zero and negative included, reads
 * "less than a minute".
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (!(minutes >= 1)) return 'less than a minute';
  if (minutes < 120) return countOf(minutes, 'minute');
  const hours = Math.round(seconds / 3_600);
  if (hours < 48) return countOf(hours, 'hour');
  return countOf(Math.round(seconds / 86_400), 'day');
}

/**
 * The time left before a deadline, in words (`"3 days"`), or `null` once it
 * has passed.
 *
 * `expires` is unix SECONDS, the wire's own field, taken as it arrives so that
 * no caller converts it: the deploy card once read it as a date string and
 * showed the same three days on every deployment for months. `now` is seconds
 * too, and defaults to the clock.
 *
 * A surface that tells a person how long a deployment has left says it with
 * this, so one deployment reads the same everywhere, whenever it is looked at.
 * What a surface says around the words is its own ("Expires in", "It stays
 * live for"), and so is what it says once the deadline has passed, which is
 * why that case is `null` rather than a sentence.
 */
export function formatTimeRemaining(
  expires: number,
  now: number = Date.now() / 1_000,
): string | null {
  const seconds = expires - now;
  return seconds > 0 ? formatDuration(seconds) : null;
}

/**
 * The last day an anonymous deployment is up, in words: `"December 13"`, month
 * first, as an American reader writes a date.
 *
 * `expires` is the lease {@link publicDeploymentExpiry} stamps, unix SECONDS
 * as the wire carries it. The day is the same for every reader, wherever they
 * are, so it is printed with no time and no zone: the deployment is up through
 * the whole of that date on every calendar on Earth.
 *
 * A surface that tells a person how long an unclaimed deployment stays says
 * it with this, beside the claim link, so one deployment names one date
 * everywhere. The sentence around it is the surface's own ("The link works
 * until"). A lease somebody asked for with a `ttl` ends at an instant, not
 * with a day, and reads through {@link formatTimeRemaining}.
 */
export function formatLastDay(expires: number): string {
  const day = new Date((expires - DAY_SECONDS - ANYWHERE_ON_EARTH_SECONDS) * 1_000);
  return `${MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function countOf(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

// =============================================================================
// FILE SIZE
// =============================================================================

/**
 * A byte count as a person reads it: `"180 KB"`, `"2.5 MB"`, `"0 Bytes"`.
 *
 * Binary units, one decimal by default, and `decimals` for a surface with its
 * own density (a dense table reads `"3 MB"` at 0). A deployment's size reads
 * this way on every surface that states one: the console, the CLI, the deploy
 * card and the API's own refusals, so one deployment is one number everywhere.
 */
export function formatFileSize(bytes: number, decimals: number = 1): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / k ** i).toFixed(decimals))} ${sizes[i]}`;
}

// =============================================================================
// RESOURCE INTERFACE CONTRACTS
// =============================================================================

/**
 * What a deploy takes: `File`s, or a path, or a list of paths.
 *
 * - **`File[]`**, wherever the SDK runs: a file input, a drop, or content
 *   made in memory. A file's name is its path and may hold folders.
 * - **`string | string[]`**, where there is a filesystem (Node, Bun): a file
 *   or a folder, or a list of them. A folder is walked.
 *
 * It is one type on every build. A build with no filesystem refuses a path
 * in words when it is handed one, and makes no request.
 */
export type DeployInput = File[] | string | string[];

/**
 * Options for deployment creation at the API contract level.
 * The SDK extends it with its own options (`signal`, `pathDetect`).
 */
export interface DeploymentUploadOptions {
  /** Optional labels for categorization and filtering */
  labels?: string[];
  /**
   * Which client is making this deploy. Closed, because the server silently
   * ignores anything outside the set — so an unchecked string turned a typo
   * into missing analytics rather than an error. See {@link DeploymentVia}.
   */
  via?: DeploymentViaType;
  /**
   * Seconds until this deployment expires; omit for one that never does.
   *
   * The platform reclaims it when the time is up — an ephemeral deployment,
   * chosen by the deployer rather than by the identity. The same word and the
   * same grammar as {@link TokenCreateOptions.ttl}, bounded by
   * {@link TTL_CONSTRAINTS}.
   *
   * **Requires a credential.** An anonymous deploy has no deployer, and the
   * platform owns anonymous lifetime as policy
   * ({@link PUBLIC_DEPLOYMENT_TTL_SECONDS}) — so a ttl on one is refused
   * rather than honoured or ignored.
   *
   * **A deployment carrying one cannot be linked to a domain.** A domain is a
   * commitment and a deadline is its opposite; the API refuses the link, which
   * is what keeps the reaper from tearing a live domain's target away.
   *
   * Immutable, like every other field of a deployment: to keep something
   * longer, redeploy.
   */
  ttl?: number;
  /**
   * Optional password that protects this deployment.
   *
   * Length: {@link PASSWORD_CONSTRAINTS.MIN_LENGTH} to
   * {@link PASSWORD_CONSTRAINTS.MAX_LENGTH} characters. Leading and trailing
   * whitespace is trimmed before validation; internal whitespace is
   * significant. Visitors are prompted to enter the password before they can
   * view the deployment — including on any custom domains pointing at it.
   * To remove protection, redeploy without a password.
   */
  password?: string;
  /** @internal Trigger server-side build. Only available via /upload endpoint. */
  build?: boolean;
  /** @internal Trigger server-side prerender. Only available via /upload endpoint. */
  prerender?: boolean;
  /**
   * Whether the platform asks the single-page question of the files and, when
   * `index.html` is an empty application shell and no `ship.json` is shipped,
   * adds the routing config that serves every path from `index.html`
   * ({@link DEPLOY_FIELDS.SPA}). Default `true`; `false` deploys the
   * files as a standard host, where a missing path is a 404.
   */
  spaDetect?: boolean;
  /**
   * @internal The command the build runs instead of the manifest's own
   * `build` script (`npm run build:site`, `hugo`, …). Only with `build`, only
   * via /upload; format in {@link BUILD_SETTINGS}, checked by
   * {@link validateBuildCommand}.
   */
  buildCommand?: string;
  /**
   * @internal The folder the built site lands in (`public`, `dist/site`),
   * relative to the project root, for projects whose output the builder does
   * not find on its own. Only with `build`, only via /upload; format in
   * {@link BUILD_SETTINGS}, checked by {@link validateOutputDir}.
   */
  outputDir?: string;
  /** @internal Captcha proof for the anonymous human deploy channel. Only available via /upload endpoint. */
  captcha?: string;
  /**
   * Makes this deploy replayable instead of repeatable.
   *
   * A deploy is not naturally idempotent: a client-side timeout on a slow
   * one leaves the caller unable to tell "it never landed" from "it landed
   * and the response was lost", and retrying produces a second deployment.
   * Send the same key on the retry and the platform replays the original
   * 201 verbatim rather than creating anything
   * ({@link IDEMPOTENCY_KEY_CONSTRAINTS.WINDOW_SECONDS}).
   *
   * **Agents are the audience.** A human notices a duplicate; an automated
   * retry does not. Pick a key that identifies the ATTEMPT — a run id, a
   * commit sha, a uuid minted before the first try — never one minted fresh
   * on each retry, which would defeat the point.
   *
   * A key replays within the account that sent it; an anonymous key is
   * ignored, and each anonymous deploy is a new deployment. Only successes
   * replay: a failed deploy retries fresh under the same key.
   */
  idempotencyKey?: string;
}

/**
 * What a caller may change on an existing deployment.
 *
 * Labels and nothing else: a deployment's content is immutable by design, so
 * this is the whole mutable surface rather than a subset someone chose.
 */
export interface DeploymentSetOptions {
  labels: string[];
}

/**
 * What `domains.set()` may create or change. Every field is optional because
 * the call is a natural-key upsert: omitting `deployment` reserves the
 * domain, naming one links or re-points it, and labels travel either way.
 *
 * `deployment` is deliberately not nullable — unlinking is refused (400).
 * See `npm/ship/CLAUDE.md`, "Domain Write Semantics".
 */
export interface DomainSetOptions {
  deployment?: string;
  labels?: string[];
}

/** What a caller may set when minting a deploy token. */
export interface TokenCreateOptions {
  /** Seconds until expiry; omit for a token that never expires. */
  ttl?: number;
  labels?: string[];
}

/**
 * Deployment resource interface - the contract all implementations must follow.
 *
 * The interface defines the minimal wire contract; the SDK extends the upload
 * options with its own (`signal`, `pathDetect`) by parameterizing:
 * `DeploymentResource<DeploymentOptions>`. The default keeps plain
 * `DeploymentResource` valid for wire-only consumers.
 */
export interface DeploymentResource<
  UploadOptions extends DeploymentUploadOptions = DeploymentUploadOptions,
> {
  upload: (input: DeployInput, options?: UploadOptions) => Promise<DeploymentCreateResponse>;
  list: (options?: ListOptions) => Promise<DeploymentListResponse>;
  get: (id: string) => Promise<Deployment>;
  set: (id: string, options: DeploymentSetOptions) => Promise<Deployment>;
  delete: (id: string) => Promise<DeploymentDeleteResponse>;
}

/**
 * Domain resource interface - the contract all implementations must follow
 */
export interface DomainResource {
  set: (name: string, options?: DomainSetOptions) => Promise<DomainSetResult>;
  list: (options?: ListOptions) => Promise<DomainListResponse>;
  get: (name: string) => Promise<Domain>;
  delete: (name: string) => Promise<DomainDeleteResponse>;
  verify: (name: string) => Promise<DomainVerifyResponse>;
  validate: (name: string) => Promise<DomainValidateResponse>;
  dns: (name: string) => Promise<DomainDnsResponse>;
  records: (name: string) => Promise<DomainRecordsResponse>;
  share: (name: string) => Promise<DomainShareResponse>;
}

/**
 * Account resource interface - the contract all implementations must follow
 */
export interface AccountResource {
  get: () => Promise<Account>;
}

/**
 * Token resource interface - the contract all implementations must follow
 */
export interface TokenResource {
  create: (options?: TokenCreateOptions) => Promise<TokenCreateResponse>;
  list: (options?: ListOptions) => Promise<TokenListResponse>;
  get: (token: string) => Promise<Token>;
  delete: (token: string) => Promise<TokenDeleteResponse>;
}

// =============================================================================
// BILLING TYPES
// =============================================================================

/**
 * How often a subscription renews. Every billed plan is sold at both
 * intervals, so a buyer chooses a plan and an interval, and nothing else.
 *
 * It never branches business logic — monthly and yearly confer identical
 * caps. It exists to be displayed and to pick a Price at checkout.
 */
export type BillingInterval = 'month' | 'year';

/**
 * One row of the plan menu, answered by `GET /plans`.
 *
 * **Vocabulary here, values from the server.** The shape is a wire contract
 * every surface agrees on; the numbers in it are policy the API owns and may
 * change on a deploy (`CLAUDE.md`, "Validation: format vs policy"). That is
 * why the public site and the console both READ this endpoint instead of
 * carrying their own copy of the price list — a hand-copied plan table was
 * the platform's longest-lived restatement.
 */
export interface Plan {
  /** Which plan this row describes. */
  readonly plan: AccountPlanType;
  /** Display name, as the marketing site and the console should print it. */
  readonly name: string;
  /**
   * What it costs, per interval — integer CENTS in USD, as the API's plan
   * table states them and as Stripe's Prices are provisioned from it. The wire
   * never carries a formatted price: formatting is the reader's job.
   *
   * **A free plan costs `{ month: 0, year: 0 }`, not a sentinel.** Free IS
   * zero, so it is a number like any other and every reader formats it with
   * the same call; a `'free'` member bought one thing — a branch in each
   * consumer that mapped it straight back to `$0`.
   *
   * `'contact'` stays, and the asymmetry is the point: "not sold at a list
   * price" is genuinely a different KIND of answer, not a different number, so
   * it is a different shape. Two shapes, and each earns its own.
   */
  readonly price: 'contact' | { readonly month: number; readonly year: number };
  /**
   * The caps this plan publishes, or `null` where the menu deliberately says
   * nothing (a plan sold by conversation publishes no numbers).
   */
  readonly caps: Caps | null;
  /**
   * What one deployment may carry on this plan, in the names and the units
   * `GET /limits` answers with. `null` exactly where `caps` is: a plan
   * publishes all its numbers or none.
   *
   * `GET /limits` stays the answer for one account, which may hold more than
   * its plan says; this is the plan as it is sold. Absent from an API older
   * than the field, so a reader treats absence as `null`.
   */
  readonly limits?: Readonly<Pick<PlatformLimits, PlatformLimitKey>> | null;
}

/**
 * Response for `GET /plans` — the whole public menu, in display order.
 *
 * Public, unauthenticated and cacheable: it describes the product, not the
 * caller. Plans the operator only ever grants by hand are absent — a menu
 * lists what can be ordered.
 *
 * An aggregate rather than a list: the registry is the bound, so there is no
 * cursor (the {@link LabelsResponse} shape).
 */
export interface PlansResponse {
  readonly plans: readonly Plan[];
}

/**
 * The body of `POST /billing/change` — the one door for "get me onto this
 * plan". Both fields required: with more than one billed plan there is no
 * honest default, and the console always knows which card was clicked.
 *
 * The SERVER decides what the change means — the rule is *up is now, down is
 * at period end* — so the client holds no copy of the ladder: a free account
 * is sent to Stripe Checkout, a billed account moving up is sent to the
 * Portal's confirmation page (money moves now, so Stripe's page takes the
 * consent), and a billed account moving down gets a Stripe Subscription
 * Schedule that applies the change at period end. The answer says which
 * happened ({@link PlanChangeResponse}).
 *
 * A move down a tier is booked only by an account that fits it: until it
 * does, the door refuses (400) with a sentence naming what to remove, and
 * the same counts as {@link PlanChangeRefusalDetails}.
 */
export interface PlanChangeRequest {
  readonly plan: AccountPlanType;
  readonly interval: BillingInterval;
}

/**
 * `details` of the change door's refusal of a move down a tier the account
 * does not fit: the account holds more members, pending invitations, custom
 * domains or platform domains than the destination allows.
 *
 * `excess` counts what to REMOVE before asking again, per kind, keyed like
 * {@link AccountUsage}; only the kinds over the destination's caps appear
 * ({@link excessOver}). Members and invitations are counted apart, since one
 * is removed and the other cancelled. The door's `message` names the same
 * counts in a sentence, and that sentence is what a surface shows; the
 * counts are for a client that acts on the refusal.
 */
export interface PlanChangeRefusalDetails {
  readonly excess: Partial<AccountUsage>;
}

/**
 * The pending plan change — a Stripe Subscription Schedule, mirrored onto the
 * account. `at` is when it applies (the current period's end, Unix seconds).
 *
 * WHO minted the schedule is deliberately not part of this shape, and both
 * kinds mirror here identically: Stripe mints one when a customer confirms a
 * cadence downgrade on its own hosted page, and the platform mints one for a
 * cheaper TIER, the single move Stripe's Customer Portal cannot express.
 *
 * Reversible until it applies, and `DELETE /billing/change` is the only way:
 * Stripe's Portal displays a pending change but offers no control to undo it.
 */
export interface ScheduledChange {
  readonly plan: AccountPlanType;
  readonly interval: BillingInterval;
  readonly at: number;
}

/**
 * The answer of `POST /billing/change` — exactly one field is set, and the
 * UNION is what holds that: an answer carrying both, or neither, does not
 * compile, so "which door was taken" is structural rather than prose.
 *
 * `url` means GO: a Stripe page (Checkout, or the Portal's confirmation page)
 * finishes the change and the browser must be redirected to it. A `url` does
 * NOT imply money moves — on the confirmation page Stripe decides whether to
 * charge now or defer the change to period end, and says which. `scheduled`
 * means DONE: the change is booked for period end by the platform itself,
 * nothing to visit, and the account's `scheduled` field now carries it.
 *
 * A client branches on the SHAPE and holds no copy of which move takes which
 * door — which is what let the server move that boundary without a wire
 * change (2026-08-25).
 */
export type PlanChangeResponse =
  /** GO: a Stripe page finishes the change. Absolute URL, single use, short-lived. */
  | { readonly url: string; readonly scheduled?: never }
  /** DONE: the downgrade is booked for period end; nothing to visit. */
  | { readonly url?: never; readonly scheduled: ScheduledChange };

/**
 * The answer of `POST /billing/portal` — Stripe's `BillingPortal.Session`,
 * projected to the one field a client needs. The Portal home: cards,
 * invoices, cancellation. Plan changes have their own door
 * ({@link PlanChangeRequest}).
 */
export interface BillingPortalSession {
  /** Absolute URL to redirect the browser to. Single use, short-lived. */
  readonly url: string;
}

/**
 * The answer of `POST /billing/sync` — the account's plan after the platform
 * re-read Stripe. The success page calls it once on arrival from Checkout,
 * instead of polling for the webhook: a card payment is settled by the time
 * Stripe redirects, so one read makes the plan current before anything
 * renders.
 */
export interface BillingSyncResponse {
  readonly plan: AccountPlanType;
  /**
   * Does Stripe bill that plan? The same fact as {@link Account.billed}, for
   * the plan named beside it. A purchase lands on a billed plan, so this is
   * what tells a Checkout arrival that the payment has landed: a plan that is
   * paid but granted (sponsored) is where the buyer stood before paying.
   */
  readonly billed: boolean;
}

// =============================================================================
// ACTIVITY TYPES
// =============================================================================

/**
 * All activity event types logged in the system.
 * Uses dot notation consistently: {resource}.{action}
 *
 * Retention: activity rows age out. An account keeps a recent window and,
 * beneath it, never fewer than its most recent handful — so a dormant
 * account's history is never empty — and a row that outlives the window
 * keeps no IP address. Activity from deploys made without an account ages
 * out sooner, and deleting an account removes its rows outright, at any age.
 */
export type ActivityEvent =
  // Account events. `account.update` is the owner renaming the account:
  // `meta.name` is the new name, and the row's actor is the owner.
  | 'account.create'
  | 'account.update'
  | 'account.key.generate'
  | 'account.plan.transition'
  | 'account.delete' // Internal, RETIRED in 3.20.0: no longer written (a deletion's record is the account's `deleted` instant, and its rows go with it). Kept so rows written before then stay typed while retention holds them; delete it in the first release after 2027-03-01
  // Person events (internal). `session.create` is a sign-in: a session born
  // to a person, on their own account, with the request's address and
  // country beside it; a session ending writes nothing, since expiry ends
  // most of them and nobody acted. `user.update` is a person renaming
  // themselves (`meta.name`), on their own account; the account that still
  // wears its birth name follows by rule, and that follow is derivable
  // rather than a second row.
  | 'session.create'
  | 'user.update'
  // `identity.create` is a sign-in provider linked to a person (`meta.provider`),
  // on their own account: the first at sign-up beside `account.create`, and
  // every later one a new way into that person's accounts.
  | 'identity.create'
  // Deployment events
  | 'deployment.create'
  | 'deployment.update'
  | 'deployment.delete'
  | 'deployment.claim'
  | 'deployment.flagged' // Internal: HTML content matched a detection rule (not user-visible)
  | 'deployment.open' // Internal: an operator opened hosted content for moderation (not user-visible)
  | 'deployment.check' // Internal: the site check's verdict on a deployment's content, `meta.verdict`, its reason in `meta.internal` (not user-visible)
  // Domain events
  | 'domain.create'
  | 'domain.update'
  | 'domain.delete'
  | 'domain.verify'
  | 'domain.setup.open' // Internal, RETIRED 2026-09-26: no longer written (the operator's pulse is the observation). Kept so rows written before then stay typed until retention ages them out (90 days); delete it in the first release after 2026-12-25
  // Token events
  | 'token.create'
  | 'token.consume'
  | 'token.delete'
  // Membership events: who joined and who left an account. `activities.user`
  // is the actor (the person who accepted, the owner who removed, the member
  // who left) and `meta.subject` the person it is about, so the two removal
  // shapes are one event told apart by `meta.by`, the remover, which a leave
  // and the termination fan-out never carry.
  | 'member.join'
  | 'member.leave'
  // Invitation events (internal: the operator's stream, never the feed,
  // because an invitation concerns an address that may never become a
  // person, and the feed shows people). `meta.email` is the invited address;
  // the actor is the owner who invited or withdrew, or the person who
  // declined. Accepting is `member.join`. A resend writes nothing, since it
  // is the same invitation again, and expiry writes nothing, since nobody
  // acted.
  | 'invitation.create'
  | 'invitation.cancel'
  | 'invitation.reject'
  // Consent events: a person connected an app to the account they were
  // shown (`meta.client` its id, `meta.app` its name, `meta.scopes` what it
  // may do). A declined consent writes nothing; tokens are the grant's
  // mechanics and write nothing; the grant's end is the connected-apps
  // surface's to record when it exists.
  | 'consent.grant'
  // Billing events (internal: the operator's stream, never the customer's
  // feed — the feed's copy of this fact is the `account.plan.transition` it
  // may become)
  | 'checkout.open'
  // Admin events (not user-visible)
  | 'admin.account.plan.update' // RETIRED in 3.20.0: no longer written (an operator's plan move is one `account.plan.transition` row whose `meta.reason` is `admin`). Kept so rows written before then stay typed while retention holds them; delete it in the first release after 2027-03-01
  | 'admin.account.suspended.update'
  | 'admin.account.ref.update'
  | 'admin.account.labels.update'
  | 'admin.deployment.delete'
  | 'admin.deployment.review' // Internal: an operator reviewed an account's outstanding deployments in one act (not user-visible)
  | 'admin.domain.delete'
  | 'admin.domain.indexing.update' // Internal: an operator's word on whether search engines may list a domain, `meta.before` and `meta.after`, each true for always, false for never, null for not said (not user-visible)
  | 'admin.impersonate';

// The billing boundary: the stream records the PLATFORM'S own acts, and
// Stripe records the subscription's life. `checkout.open` is ours — the
// platform mints the Session, and it is the one billing act that exists
// before Stripe holds anything. `account.plan.transition` is ours — what a
// change MEANS, entitlement crossing our threshold. Everything between those
// two edges (invoices, refunds, disputes, retries, scheduled changes) is the
// subscription's own history, which belongs to Stripe as merchant of record
// and is shown to the customer in the Customer Portal; none of it is
// restated here. Refusals write no history either: the stream records what
// happened to resources, never what was declined — a detection
// (`deployment.flagged`) is a fact discovered about content, not a refusal.

/**
 * The events an account's own feed shows: curated meaning, where everything
 * else in the stream is the operator's forensics. One list, the owner of
 * both the API's filter and the type; the retention floor covers exactly
 * these, since the floor exists to keep a dormant account's feed from
 * reading empty.
 */
export const USER_VISIBLE_EVENTS = [
  'account.create',
  'account.update',
  'account.key.generate',
  'account.plan.transition',
  'deployment.create',
  'deployment.update',
  'deployment.delete',
  'deployment.claim',
  'domain.create',
  'domain.update',
  'domain.delete',
  'domain.verify',
  'token.create',
  'token.consume',
  'token.delete',
  'member.join',
  'member.leave',
  'consent.grant',
] as const satisfies readonly ActivityEvent[];

/** An event the feed shows: derived from {@link USER_VISIBLE_EVENTS}, never restated. */
export type UserVisibleActivityEvent = (typeof USER_VISIBLE_EVENTS)[number];

/**
 * Activity record returned from the API
 */
export interface Activity {
  /** The event type */
  event: ActivityEvent;
  /** Unix timestamp (seconds) when the activity occurred */
  created: number;
  /** Associated deployment ID (if applicable) */
  deployment?: string;
  /** Associated domain name (if applicable) */
  domain?: string;
  /** JSON-encoded metadata (parse with JSON.parse) */
  meta?: string;
}

/**
 * Parsed activity metadata.
 * Different events populate different fields.
 *
 * Naming convention: meta booleans are event-scoped predicates and carry
 * their prefix (`isUpdate`, `wasVerified`, `hasConfig`, `hasPassword`),
 * while entity booleans are bare nouns (`Deployment.config`,
 * `Deployment.password`). Two vocabularies, each internally consistent —
 * deliberate, not drift.
 */
export interface ActivityMeta {
  // Deployment events
  /** Number of files in deployment */
  files?: number;
  /** Total size in bytes */
  size?: number;
  /** Whether deployment has a ship.json config */
  hasConfig?: boolean;
  /** Whether deployment has a password set */
  hasPassword?: boolean;
  /**
   * The client/tool that created the deployment.
   *
   * Narrower than {@link Deployment.via}, deliberately: the entity is
   * `string | null` because stored rows predate the vocabulary, while an
   * activity is only ever written by code that names one. It is here rather
   * than read off the deployment because the deployment row is deleted at
   * expiry or on request and the activity is not — this is where a deploy's
   * origin stays answerable afterwards.
   */
  via?: DeploymentViaType;

  // Member events (`member.join`, `member.leave`)
  /** The person the event is about, by user id: who joined, who left, who was removed. */
  subject?: string;
  /** On `member.leave` only, and only when somebody else acted: the remover's user id. A leave names nobody here. */
  by?: string;

  // Domain events
  /** Whether this was an update (vs create) */
  isUpdate?: boolean;
  /** Whether domain was already verified */
  wasVerified?: boolean;
  /** Previous deployment ID before relinking */
  previousDeployment?: string;
  /** Labels that were set/updated */
  labels?: string[];

  // Account and invitation events
  /** OAuth provider name */
  provider?: string;
  /** The owner's address on `account.create`; the invited address on `invitation.*`; the person's on `member.*`. */
  email?: string;
  /** The owner's display name on `account.create`; the account's new name on `account.update`; the person's new name on `user.update`. */
  name?: string;

  // Consent events (`consent.grant`)
  /** The connected app's client id. */
  client?: string;
  /** The connected app's name, as it registered it. */
  app?: string;
  /** The scopes the person granted. */
  scopes?: string[];

  // Plan transition events
  /** Previous plan */
  from?: string;
  /** New plan */
  to?: string;

  /** Allow additional fields for future use */
  [key: string]: unknown;
}

/**
 * Response from GET /activities endpoint
 */
export interface ActivityListResponse extends ListResponse {
  /** Array of activities */
  activities: Activity[];
}

// =============================================================================
// FILE UPLOAD TYPES
// =============================================================================

/**
 * File status constants for validation state tracking
 */
export const FileValidationStatus = {
  /** File is pending validation */
  PENDING: 'pending',
  /** File failed during processing (before validation) */
  PROCESSING_ERROR: 'processing_error',
  /** File was excluded by validation warning (not an error) */
  EXCLUDED: 'excluded',
  /** File failed validation (blocks deployment) */
  VALIDATION_FAILED: 'validation_failed',
  /** File passed validation and is ready for deployment */
  READY: 'ready',
} as const;

export type FileValidationStatusType =
  (typeof FileValidationStatus)[keyof typeof FileValidationStatus];

/**
 * A validation issue with a display-ready message
 *
 * Issues are either errors (in errors[] array) or warnings (in warnings[] array).
 * The array position determines severity - no need to duplicate it in the object.
 */
export interface ValidationIssue {
  /** File path that triggered this issue */
  file: string;

  /** Display-ready message explaining the issue */
  message: string;
}

/**
 * Minimal file interface required for validation
 */
export interface ValidatableFile {
  name: string;
  size: number;
  status?: FileValidationStatusType;
  statusMessage?: string;
}

/**
 * File validation result with severity-based issue reporting
 *
 * Validation checks files against constraints and categorizes issues by severity:
 * - **Errors**: Block deployment (file too large, invalid type, etc.)
 * - **Warnings**: Exclude files but allow deployment (empty files, etc.)
 *
 * @example
 * ```typescript
 * const result = validateFiles(files, config);
 *
 * if (!result.canDeploy) {
 *   // Has errors - must fix before deploying
 *   console.error('Deployment blocked:', result.errors);
 * } else if (result.warnings.length > 0) {
 *   // Has warnings - deployment proceeds, some files excluded
 *   console.warn('Files excluded:', result.warnings);
 *   deploy(result.validFiles);
 * } else {
 *   // All files valid
 *   deploy(result.validFiles);
 * }
 * ```
 */
export interface FileValidationResult<T extends ValidatableFile> {
  /** All files with updated status */
  files: T[];

  /** Files ready for deployment (status: 'ready') */
  validFiles: T[];

  /** Blocking errors that prevent deployment */
  errors: ValidationIssue[];

  /** Non-blocking warnings (files excluded but deployment allowed) */
  warnings: ValidationIssue[];

  /** Whether deployment can proceed (true if errors.length === 0) */
  canDeploy: boolean;
}

/**
 * Represents a file that has been uploaded and stored
 */
export interface UploadedFile {
  key: string;
  etag: string;
  size: number;
  validated?: boolean;
}

// =============================================================================
// DOMAIN UTILITIES
// =============================================================================

/**
 * Whether a domain is a platform domain: a domain under this serve domain.
 * Platform domains are free and need no DNS verification.
 *
 * @example isPlatformDomain("www.shipstatic.com", "shipstatic.com") → true
 * @example isPlatformDomain("example.com", "shipstatic.com") → false
 */
export function isPlatformDomain(domain: string, serveDomain: string): boolean {
  return domain.endsWith(`.${serveDomain}`);
}

/**
 * Whether a domain is a custom domain: any domain that is not a platform
 * domain under this serve domain. Custom domains are billable and need DNS
 * verification.
 *
 * @example isCustomDomain("example.com", "shipstatic.com") → true
 * @example isCustomDomain("www.shipstatic.com", "shipstatic.com") → false
 */
export function isCustomDomain(domain: string, serveDomain: string): boolean {
  return !isPlatformDomain(domain, serveDomain);
}

/**
 * The part of a platform domain before its serve domain. Null for any other
 * domain.
 *
 * @example extractSubdomain("www.shipstatic.com", "shipstatic.com") → "www"
 * @example extractSubdomain("example.com", "shipstatic.com") → null
 */
export function extractSubdomain(domain: string, serveDomain: string): string | null {
  if (!isPlatformDomain(domain, serveDomain)) {
    return null;
  }
  return domain.slice(0, -(serveDomain.length + 1)); // +1 for the dot
}

/**
 * A deployment's address under a serve domain: the hostname it is served at,
 * its deployment id as the one first label.
 *
 * @example addressOf("happy-cat-abc1234", "shipstatic.com") → "happy-cat-abc1234.shipstatic.com"
 */
export function addressOf(deployment: string, serveDomain: string): string {
  return `${deployment}.${serveDomain}`;
}

/**
 * The deployment a hostname names: its first label, split off literally, when
 * that label is a deployment id; otherwise null. Reads the id out of an
 * address and out of a bare id alike. `isDeployment` alone is not this test,
 * because it also accepts a dotted suffix.
 *
 * @example deploymentOf("happy-cat-abc1234.shipstatic.com") → "happy-cat-abc1234"
 * @example deploymentOf("happy-cat-abc1234") → "happy-cat-abc1234"
 * @example deploymentOf("www.shipstatic.com") → null
 */
export function deploymentOf(hostname: string): string | null {
  const dot = hostname.indexOf('.');
  const label = dot === -1 ? hostname : hostname.slice(0, dot);
  return isDeployment(label) ? label : null;
}

/**
 * Whether a hostname is a deployment's address under this serve domain:
 * exactly one label in the deployment grammar, then the serve domain.
 *
 * @example isAddress("happy-cat-abc1234.shipstatic.com", "shipstatic.com") → true
 * @example isAddress("happy-cat-abc1234.docs.shipstatic.com", "shipstatic.com") → false
 * @example isAddress("www.shipstatic.com", "shipstatic.com") → false
 */
export function isAddress(hostname: string, serveDomain: string): boolean {
  const deployment = deploymentOf(hostname);
  return deployment !== null && hostname === addressOf(deployment, serveDomain);
}

/**
 * Generate HTTPS URL for a deployment hostname.
 */
export function generateDeploymentUrl(deployment: string): string {
  return `https://${deployment}`;
}

/**
 * Generate HTTPS URL for a domain.
 */
export function generateDomainUrl(domain: string): string {
  return `https://${domain}`;
}

// =============================================================================
// LABEL UTILITIES
// =============================================================================

/**
 * A label is a short identifier attached to a deployment, a domain or a token.
 * It has one of two forms:
 *
 * - a word: `production`, `v1.2.3`, `us-east-1`
 * - a key and a value, split by one `:`: `env:production`, `team:web`
 *
 * Each side is lowercase letters and digits, with single `.`, `_` or `-`
 * between them. The whole label, the key and the `:` and the value together,
 * counts toward {@link LABEL_CONSTRAINTS.MAX_LENGTH}.
 *
 * The platform stores a label in lowercase and shows it as stored. It reads
 * nothing from a key or a value and changes no behaviour because of one: a
 * label describes a resource and lets its owner find it. So a resource may carry several
 * values for one key (`team:web` and `team:api`), and only the same label
 * twice is refused.
 *
 * Labels stay a list of strings on the wire and in storage. A caller that
 * wants a key's value splits on the `:` itself.
 */
export const LABEL_CONSTRAINTS = {
  /** Minimum label length in characters. */
  MIN_LENGTH: 3,
  /**
   * Maximum label length in characters. A key, its `:` and its value share it,
   * and it fits a key with a UUID (36 characters) or a full git SHA (40).
   */
  MAX_LENGTH: 63,
  /** Maximum number of labels on one resource. */
  MAX_COUNT: 10,
} as const;

/**
 * The shape of a label: one side, or two with a `:` between them. A side is
 * lowercase letters and digits with single `.`, `_` or `-` between them, and
 * the pattern spells it twice. Length is {@link LABEL_CONSTRAINTS}' rule, and
 * {@link validateLabel} applies both.
 *
 * Matches: `production`, `v1.2.3`, `env:production`, `commit:3f9c2ab`
 * Refuses: `-prod`, `foo--bar`, `:production`, `env:`, `a:b:c`, `Env:Prod`
 */
export const LABEL_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*(?::[a-z0-9]+(?:[._-][a-z0-9]+)*)?$/;

/**
 * Validate one label and return it normalized: trimmed and lowercased, then
 * held to {@link LABEL_CONSTRAINTS}' length and to {@link LABEL_PATTERN}.
 * Throws `ShipError.validation` when it does not fit.
 *
 * Lowercasing is the one normalization and it applies to both sides of a
 * `:`, so `Env:Prod` is stored as `env:prod`. A value that must keep its
 * case does not belong in a label.
 *
 * The one label check on the platform: the SDK and the console call it for
 * fast feedback and the API calls it as the boundary, so all three refuse
 * the same strings in the same words.
 */
export function validateLabel(value: unknown): string {
  if (typeof value !== 'string') {
    throw ShipError.validation('Labels must be strings');
  }
  const label = value.trim().toLowerCase();
  if (label.length < LABEL_CONSTRAINTS.MIN_LENGTH) {
    throw ShipError.validation(
      `Labels must be at least ${LABEL_CONSTRAINTS.MIN_LENGTH} characters long`,
    );
  }
  if (label.length > LABEL_CONSTRAINTS.MAX_LENGTH) {
    throw ShipError.validation(
      `Labels must be no more than ${LABEL_CONSTRAINTS.MAX_LENGTH} characters long`,
    );
  }
  if (!LABEL_PATTERN.test(label)) {
    throw ShipError.validation(
      'Labels use letters and numbers, with . _ or - between them, and can have one : between a key and a value, like env:production',
    );
  }
  return label;
}

/**
 * Validate a resource's labels and return them normalized, each through
 * {@link validateLabel}. Absent (`undefined` / `null`) returns `undefined`;
 * an empty array returns as is, which is how an update clears every label.
 * At most {@link LABEL_CONSTRAINTS.MAX_COUNT}, and no label twice after
 * normalization.
 *
 * It takes any value, like the other checks here, because two callers hand it
 * one the compiler has not seen: the API's multipart door (a parsed JSON
 * field) and an SDK caller without TypeScript.
 */
export function validateLabels(labels: string[]): string[];
export function validateLabels(labels: unknown): string[] | undefined;
export function validateLabels(labels: unknown): string[] | undefined {
  if (labels === undefined || labels === null) return undefined;
  if (!Array.isArray(labels)) {
    throw ShipError.validation('Labels must be an array');
  }
  if (labels.length > LABEL_CONSTRAINTS.MAX_COUNT) {
    throw ShipError.validation(`Maximum ${LABEL_CONSTRAINTS.MAX_COUNT} labels allowed`);
  }
  const normalized = labels.map(validateLabel);
  if (new Set(normalized).size !== normalized.length) {
    throw ShipError.validation('Duplicate labels are not allowed');
  }
  return normalized;
}

/**
 * Serialize labels array to JSON string for database storage.
 * Returns null for empty or undefined arrays.
 *
 * @example serializeLabels(['web', 'production']) → '["web","production"]'
 * @example serializeLabels([]) → null
 * @example serializeLabels(undefined) → null
 */
export function serializeLabels(labels: string[] | undefined): string | null {
  if (!labels || labels.length === 0) return null;
  return JSON.stringify(labels);
}

/**
 * Deserialize labels from JSON string to array.
 * Always returns an array — empty array for null/empty/invalid input.
 *
 * @example deserializeLabels('["web","production"]') → ['web', 'production']
 * @example deserializeLabels(null) → []
 * @example deserializeLabels('') → []
 */
export function deserializeLabels(labelsJson: string | null): string[] {
  if (!labelsJson) return [];
  try {
    const parsed = JSON.parse(labelsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// =============================================================================
// BUILD SETTINGS
// =============================================================================

/**
 * The format of the two per-deploy build settings a caller may name when the
 * builder's own detection is not enough: the command to run and the folder
 * the site lands in. Format rules only, the format/policy split this file
 * keeps everywhere: WHAT a value may look like lives here so both the console
 * (fast feedback) and the API (the boundary) refuse the same strings; whether
 * the command builds anything is the build's verdict, not a rule.
 *
 * Both are read only by first-party `/upload`, only with `build`, and both
 * run inside the throwaway container that already runs the project's own
 * arbitrary code, which is why the command's format is a shape rule (one
 * line, bounded) and not a safety rule. The folder's rule is what keeps it a
 * folder OF the project: relative, no parent segments, no leading slash.
 */
export const BUILD_SETTINGS = {
  /** A build command is one line, non-empty, and bounded. */
  COMMAND_MAX_LENGTH: 200,
  /** An output folder is a bounded relative path. */
  OUTPUT_DIR_MAX_LENGTH: 100,
  /** Path segments and separators only: `dist`, `dist/site`, `.output/public`. */
  OUTPUT_DIR_PATTERN: /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/,
} as const;

/**
 * Validate an optional build command and return it normalized (trimmed).
 * Absent → `undefined`. Present → one line, 1 to
 * {@link BUILD_SETTINGS.COMMAND_MAX_LENGTH} characters, no control characters.
 */
export function validateBuildCommand(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw ShipError.validation('Build command must be a string');
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > BUILD_SETTINGS.COMMAND_MAX_LENGTH) {
    throw ShipError.validation(
      `Build command must be between 1 and ${BUILD_SETTINGS.COMMAND_MAX_LENGTH} characters`,
    );
  }
  // biome-ignore lint/suspicious/noControlCharactersInRegex: a command is one line; a newline or any other control character is a second one
  if (/[\x00-\x1f\x7f]/.test(trimmed)) {
    throw ShipError.validation('Build command must be a single line');
  }
  return trimmed;
}

/**
 * Validate an optional output folder and return it normalized (trimmed, no
 * trailing slash). Absent → `undefined`. Present → a relative path of plain
 * segments, no `..`, no leading slash, at most
 * {@link BUILD_SETTINGS.OUTPUT_DIR_MAX_LENGTH} characters.
 */
export function validateOutputDir(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw ShipError.validation('Output folder must be a string');
  }
  const trimmed = value.trim().replace(/\/+$/, '');
  if (trimmed.length === 0 || trimmed.length > BUILD_SETTINGS.OUTPUT_DIR_MAX_LENGTH) {
    throw ShipError.validation(
      `Output folder must be between 1 and ${BUILD_SETTINGS.OUTPUT_DIR_MAX_LENGTH} characters`,
    );
  }
  if (
    !BUILD_SETTINGS.OUTPUT_DIR_PATTERN.test(trimmed) ||
    trimmed.split('/').some((segment) => segment === '..' || segment === '.')
  ) {
    throw ShipError.validation(
      'Output folder must be a relative path inside the project, like dist or dist/site',
    );
  }
  return trimmed;
}

// =============================================================================
// PASSWORD UTILITIES
// =============================================================================

/**
 * Length constraints for the optional deployment password
 * (`DeploymentUploadOptions.password`). Single source of truth shared across
 * platform consumers.
 */
export const PASSWORD_CONSTRAINTS = {
  /** Minimum password length in characters */
  MIN_LENGTH: 6,
  /** Maximum password length in characters */
  MAX_LENGTH: 128,
} as const;

/**
 * Validate an optional deployment password and return it normalized.
 *
 * Absent (`undefined` / `null`) → returns `undefined`. Present → trim
 * leading/trailing whitespace, then validate against `PASSWORD_CONSTRAINTS`
 * length bounds (internal whitespace is significant and counts toward
 * length). Throws `ShipError.validation` on breach; returns the trimmed
 * value.
 *
 * The trim is canonical: at upload, the API hashes the trimmed value; at
 * unlock, the serving worker trims submissions before hashing. Submission and storage
 * agree byte-for-byte. Length validation runs on the trimmed value because
 * that's the user's actual intent — and it disarms a class of invisible
 * foot-guns (trailing newlines from copy/paste, mobile auto-spacing,
 * password-manager artifacts).
 *
 * Single source of truth shared by SDK (client-side validation, return
 * ignored) and API (server-side enforcement, return threaded into config).
 * Length is part of the wire-format contract; strength rules, if added later,
 * stay server-side. See `CLAUDE.md` "Validation: format vs policy".
 */
export function validatePassword(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw ShipError.validation('Password must be a string');
  }
  const trimmed = value.trim();
  if (
    trimmed.length < PASSWORD_CONSTRAINTS.MIN_LENGTH ||
    trimmed.length > PASSWORD_CONSTRAINTS.MAX_LENGTH
  ) {
    throw ShipError.validation(
      `Password must be between ${PASSWORD_CONSTRAINTS.MIN_LENGTH} and ${PASSWORD_CONSTRAINTS.MAX_LENGTH} characters`,
    );
  }
  return trimmed;
}
