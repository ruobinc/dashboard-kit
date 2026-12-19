import "server-only"

import { createHmac, randomUUID } from "node:crypto"

import type { Aggregation, DataSource, FieldMap, Query, Row, Value } from "./types"

// Tableau adapter: VizQL Data Service (VDS).
// Flow: Connected App JWT -> REST sign-in -> query-datasource -> sign-out.
// Credentials come only from server-side environment variables (TABLEAU_*).
// Never prefix them with NEXT_PUBLIC_ and never pass them to client components.

export type TableauConfig = {
  /** e.g. https://prod-apnortheast-a.online.tableau.com */
  serverUrl: string
  /** Site content URL (the part after /site/ in the browser). Empty for the default site. */
  site: string
  /** REST API version used for sign-in and sign-out. */
  apiVersion: string
  /** The Tableau user the Connected App acts as. */
  username: string
  clientId: string
  secretId: string
  secretValue: string
  datasourceLuid: string
}

const DEFAULT_API_VERSION = "3.21"
const REQUEST_TIMEOUT_MS = 30_000
/** The only scope query-datasource needs. */
const SCOPES = ["tableau:viz_data_service:read"]

/**
 * Reads the TABLEAU_* variables. Throws naming the missing variables (never values).
 * Reads process.env statically so Next.js can key cached results on these values.
 */
export function readTableauConfig(): TableauConfig {
  const config = {
    serverUrl: process.env.TABLEAU_SERVER_URL ?? "",
    site: process.env.TABLEAU_SITE ?? "",
    apiVersion: process.env.TABLEAU_API_VERSION || DEFAULT_API_VERSION,
    username: process.env.TABLEAU_USERNAME ?? "",
    clientId: process.env.TABLEAU_CLIENT_ID ?? "",
    secretId: process.env.TABLEAU_SECRET_ID ?? "",
    secretValue: process.env.TABLEAU_SECRET_VALUE ?? "",
    datasourceLuid: process.env.TABLEAU_DATASOURCE_LUID ?? "",
  }
  const required = {
    TABLEAU_SERVER_URL: config.serverUrl,
    TABLEAU_USERNAME: config.username,
    TABLEAU_CLIENT_ID: config.clientId,
    TABLEAU_SECRET_ID: config.secretId,
    TABLEAU_SECRET_VALUE: config.secretValue,
    TABLEAU_DATASOURCE_LUID: config.datasourceLuid,
  }
  const missing = Object.entries(required)
    .filter(([, value]) => !value)
    .map(([name]) => name)
  if (missing.length > 0) {
    throw new Error(`DATA_SOURCE=tableau needs these environment variables: ${missing.join(", ")}`)
  }
  return { ...config, serverUrl: config.serverUrl.replace(/\/+$/, "") }
}

const base64url = (input: string | Buffer) => Buffer.from(input).toString("base64url")

/** Connected App (direct trust) JWT, HS256, valid for 5 minutes. */
export function createJwt(config: TableauConfig, now = Date.now()): string {
  const header = { alg: "HS256", typ: "JWT", kid: config.secretId, iss: config.clientId }
  const seconds = Math.floor(now / 1000)
  const payload = {
    iss: config.clientId,
    aud: "tableau",
    sub: config.username,
    jti: randomUUID(),
    scp: SCOPES,
    iat: seconds,
    exp: seconds + 5 * 60,
  }
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`
  const signature = createHmac("sha256", config.secretValue).update(unsigned).digest()
  return `${unsigned}.${base64url(signature)}`
}

const VDS_FUNCTIONS: Record<Aggregation, string> = {
  sum: "SUM",
  avg: "AVG",
  min: "MIN",
  max: "MAX",
  count: "COUNT",
}

/** Builds the query-datasource request body. Row keys come back as the logical field names. */
export function buildVdsRequest(query: Query, fields: FieldMap, datasourceLuid: string) {
  const caption = (name: string) => {
    const value = fields[name]
    if (!value) throw new Error(`Unknown field "${name}". Add it to fields.ts.`)
    return value
  }
  return {
    datasource: { datasourceLuid },
    query: {
      fields: [
        ...(query.dimensions ?? []).map((d) => ({
          fieldCaption: caption(d.field),
          fieldAlias: d.field,
          ...(d.grain === "day" ? { function: "TRUNC_DAY" } : {}),
        })),
        ...query.measures.map((m) => ({
          fieldCaption: caption(m.field),
          fieldAlias: m.field,
          function: VDS_FUNCTIONS[m.aggregation],
        })),
      ],
      filters: (query.filters ?? []).map((f) => ({
        field: { fieldCaption: caption(f.field) },
        filterType: "QUANTITATIVE_DATE",
        quantitativeFilterType: "RANGE",
        minDate: f.from,
        maxDate: f.to,
      })),
    },
    options: { returnFormat: "OBJECTS", disaggregate: false },
  }
}

/** Normalizes VDS rows to the common shape. */
export function parseVdsRows(data: unknown, query: Query): Row[] {
  if (!Array.isArray(data)) throw new Error("Tableau returned no data array")
  const dimensions = query.dimensions ?? []
  const rows = data.map((item: Record<string, unknown>) => {
    const row: Row = {}
    for (const d of dimensions) {
      const value = item[d.field]
      row[d.field] =
        value == null ? null : d.grain === "day" ? String(value).slice(0, 10) : String(value)
    }
    for (const m of query.measures) {
      const value = item[m.field]
      row[m.field] =
        typeof value === "number" || typeof value === "string" ? (value as Value) : null
    }
    return row
  })
  // An aggregate-only query that matched nothing comes back as one all-null row.
  if (dimensions.length === 0) {
    return rows.filter((row) => query.measures.some((m) => row[m.field] != null))
  }
  return rows
}

async function failure(step: string, response: Response): Promise<Error> {
  const text = await response.text().catch(() => "")
  let detail = text.slice(0, 500)
  try {
    const body = JSON.parse(text)
    const error = body.error ?? body
    detail = [error.errorCode ?? error.code, error.message ?? error.summary ?? error.detail]
      .filter(Boolean)
      .join(": ")
  } catch {
    // Not JSON (for example an HTML error page): keep the start of the text.
  }
  return new Error(`Tableau ${step} failed (HTTP ${response.status})${detail ? `: ${detail}` : ""}`)
}

export function createTableauSource(
  config: TableauConfig,
  fields: FieldMap,
  fetchImpl: typeof fetch = fetch,
): DataSource {
  const post = (url: string, body: unknown, token?: string) =>
    fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { "X-Tableau-Auth": token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

  const restUrl = `${config.serverUrl}/api/${config.apiVersion}`

  return {
    async query(query) {
      const body = buildVdsRequest(query, fields, config.datasourceLuid)

      const signIn = await post(`${restUrl}/auth/signin`, {
        credentials: { jwt: createJwt(config), site: { contentUrl: config.site } },
      })
      if (!signIn.ok) throw await failure("sign-in", signIn)
      const token: unknown = (await signIn.json())?.credentials?.token
      if (typeof token !== "string") throw new Error("Tableau sign-in returned no token")

      try {
        const response = await post(
          `${config.serverUrl}/api/v1/vizql-data-service/query-datasource`,
          body,
          token,
        )
        if (!response.ok) throw await failure("query", response)
        const result = await response.json()
        return parseVdsRows(result?.data, query)
      } finally {
        // Best effort: end the session so tokens do not pile up.
        await post(`${restUrl}/auth/signout`, undefined, token).catch(() => undefined)
      }
    },
  }
}
