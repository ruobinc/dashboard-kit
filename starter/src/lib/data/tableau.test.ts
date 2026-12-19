import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import { afterEach, test } from "node:test"

import {
  buildVdsRequest,
  createJwt,
  createTableauSource,
  readTableauConfig,
  type TableauConfig,
} from "./tableau.ts"
import type { Query } from "./types.ts"

// Fake credentials for tests only. Real ones live in .env.local.
const config: TableauConfig = {
  serverUrl: "https://tableau.example.com",
  site: "mysite",
  apiVersion: "3.21",
  username: "dashboard-bot",
  clientId: "client-123",
  secretId: "secret-id-456",
  secretValue: "test-secret-value-do-not-use",
  datasourceLuid: "ds-luid-789",
}

const fields = { date: "Order Date", region: "Region", revenue: "Sales", orders: "Orders" }

const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"))

type Call = { url: string; init: RequestInit }

/** A fake fetch that answers sign-in, query and sign-out like Tableau does. */
function fakeTableau(answer: (body: unknown) => Response) {
  const calls: Call[] = []
  const fetchImpl = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init })
    const path = new URL(String(url)).pathname
    if (path.endsWith("/auth/signin")) {
      return Response.json({ credentials: { token: "session-token" } })
    }
    if (path.endsWith("/auth/signout")) return new Response(null, { status: 204 })
    return answer(JSON.parse(String(init.body)))
  }) as typeof fetch
  return { calls, fetchImpl }
}

const ENV_NAMES = [
  "TABLEAU_SERVER_URL",
  "TABLEAU_SITE",
  "TABLEAU_API_VERSION",
  "TABLEAU_USERNAME",
  "TABLEAU_CLIENT_ID",
  "TABLEAU_SECRET_ID",
  "TABLEAU_SECRET_VALUE",
  "TABLEAU_DATASOURCE_LUID",
]
const savedEnv = Object.fromEntries(ENV_NAMES.map((n) => [n, process.env[n]]))
afterEach(() => {
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test("readTableauConfig names missing variables without showing values", () => {
  for (const name of ENV_NAMES) delete process.env[name]
  process.env.TABLEAU_SECRET_VALUE = "super-secret"
  process.env.TABLEAU_SERVER_URL = "https://tableau.example.com/"
  assert.throws(readTableauConfig, (error: Error) => {
    assert.match(error.message, /TABLEAU_USERNAME/)
    assert.match(error.message, /TABLEAU_DATASOURCE_LUID/)
    assert.doesNotMatch(error.message, /TABLEAU_SECRET_VALUE|super-secret/)
    return true
  })
  process.env.TABLEAU_USERNAME = "u"
  process.env.TABLEAU_CLIENT_ID = "c"
  process.env.TABLEAU_SECRET_ID = "s"
  process.env.TABLEAU_DATASOURCE_LUID = "d"
  const read = readTableauConfig()
  assert.equal(read.serverUrl, "https://tableau.example.com")
  assert.equal(read.apiVersion, "3.21")
  assert.equal(read.site, "")
})

test("createJwt makes an HS256 Connected App token with the VDS scope", () => {
  const now = Date.UTC(2026, 11, 19)
  const [header, payload, signature] = createJwt(config, now).split(".")
  assert.deepEqual(decode(header), {
    alg: "HS256",
    typ: "JWT",
    kid: config.secretId,
    iss: config.clientId,
  })
  const claims = decode(payload)
  assert.equal(claims.sub, config.username)
  assert.equal(claims.aud, "tableau")
  assert.deepEqual(claims.scp, ["tableau:viz_data_service:read"])
  assert.equal(claims.exp - claims.iat, 300)
  const expected = createHmac("sha256", config.secretValue)
    .update(`${header}.${payload}`)
    .digest("base64url")
  assert.equal(signature, expected)
})

test("buildVdsRequest maps logical fields to captions and aliases", () => {
  const query: Query = {
    dimensions: [{ field: "date", grain: "day" }, { field: "region" }],
    measures: [{ field: "revenue", aggregation: "sum" }],
    filters: [{ field: "date", from: "2026-11-19", to: "2026-12-18" }],
  }
  assert.deepEqual(buildVdsRequest(query, fields, "ds"), {
    datasource: { datasourceLuid: "ds" },
    query: {
      fields: [
        { fieldCaption: "Order Date", fieldAlias: "date", function: "TRUNC_DAY" },
        { fieldCaption: "Region", fieldAlias: "region" },
        { fieldCaption: "Sales", fieldAlias: "revenue", function: "SUM" },
      ],
      filters: [
        {
          field: { fieldCaption: "Order Date" },
          filterType: "QUANTITATIVE_DATE",
          quantitativeFilterType: "RANGE",
          minDate: "2026-11-19",
          maxDate: "2026-12-18",
        },
      ],
    },
    options: { returnFormat: "OBJECTS", disaggregate: false },
  })
  assert.throws(
    () => buildVdsRequest({ measures: [{ field: "x", aggregation: "sum" }] }, fields, "ds"),
    /Unknown field "x"/,
  )
})

test("query signs in, queries with the session token, normalizes rows, signs out", async () => {
  const { calls, fetchImpl } = fakeTableau(() =>
    Response.json({
      data: [
        { date: "2026-12-01 00:00:00", revenue: 120.5 },
        { date: "2026-12-02", revenue: null },
      ],
    }),
  )
  const rows = await createTableauSource(config, fields, fetchImpl).query({
    dimensions: [{ field: "date", grain: "day" }],
    measures: [{ field: "revenue", aggregation: "sum" }],
  })
  assert.deepEqual(rows, [
    { date: "2026-12-01", revenue: 120.5 },
    { date: "2026-12-02", revenue: null },
  ])
  assert.deepEqual(
    calls.map((c) => c.url),
    [
      "https://tableau.example.com/api/3.21/auth/signin",
      "https://tableau.example.com/api/v1/vizql-data-service/query-datasource",
      "https://tableau.example.com/api/3.21/auth/signout",
    ],
  )
  const signIn = JSON.parse(String(calls[0].init.body))
  assert.equal(signIn.credentials.site.contentUrl, "mysite")
  assert.equal(signIn.credentials.jwt.split(".").length, 3)
  const headers = calls[1].init.headers as Record<string, string>
  assert.equal(headers["X-Tableau-Auth"], "session-token")
  // The secret itself is never sent, only the signature made with it.
  for (const call of calls) {
    assert.doesNotMatch(JSON.stringify(call.init), new RegExp(config.secretValue))
  }
})

test("an aggregate-only query that matched nothing returns no rows", async () => {
  const { fetchImpl } = fakeTableau(() => Response.json({ data: [{ revenue: null }] }))
  const rows = await createTableauSource(config, fields, fetchImpl).query({
    measures: [{ field: "revenue", aggregation: "sum" }],
  })
  assert.deepEqual(rows, [])
})

test("a query error throws with Tableau's error code and still signs out", async () => {
  const { calls, fetchImpl } = fakeTableau(() =>
    Response.json(
      { errorCode: "400803", message: "Unknown field caption: Sales" },
      { status: 400 },
    ),
  )
  await assert.rejects(
    createTableauSource(config, fields, fetchImpl).query({
      measures: [{ field: "revenue", aggregation: "sum" }],
    }),
    (error: Error) => {
      assert.match(error.message, /query failed \(HTTP 400\): 400803: Unknown field caption/)
      assert.doesNotMatch(error.message, new RegExp(config.secretValue))
      return true
    },
  )
  assert.ok(calls.at(-1)?.url.endsWith("/auth/signout"))
})

test("a sign-in failure throws before any query", async () => {
  const calls: string[] = []
  const fetchImpl = (async (url: string | URL) => {
    calls.push(String(url))
    return Response.json(
      { error: { code: "401001", summary: "Signin Error", detail: "Invalid JWT" } },
      { status: 401 },
    )
  }) as typeof fetch
  await assert.rejects(
    createTableauSource(config, fields, fetchImpl).query({
      measures: [{ field: "revenue", aggregation: "sum" }],
    }),
    /sign-in failed \(HTTP 401\): 401001: Signin Error/,
  )
  assert.equal(calls.length, 1)
})
