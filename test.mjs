import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import handle from "./netlify/functions/kurs.mjs";
import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { mkdtemp, rm } from "node:fs/promises";
const directory = await mkdtemp("./test-");
const srv = new BlobsServer({ directory, token: "test" });
const { port } = await srv.start();
setEnvironmentContext({
  edgeURL: "http://localhost:" + port,
  uncachedEdgeURL: "http://localhost:" + port,
  siteID: "test",
  token: "test",
});
process.env.TEACHER_CODE = randomUUID();
const base = { group: "BK-1", name: "Fuchs", password: randomUUID() };
async function call(action, params = {}, cookie = "", status = 200) {
  const r = await handle(
    new Request("https://example.org/.netlify/functions/kurs", {
      method: "POST",
      headers: {
        origin: "https://example.org",
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ ...base, action, ...params }),
    }),
    { ip: "127.0.0.1" },
  );
  const data = await r.json();
  console.log(action, r.status, data.error || "");
  assert.equal(r.status, status);
  return { ...data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
}
try {
  const u = await call("register");
  await call("list", {}, u.cookie, 403);
  await call("teacher", { code: "wrong" }, "", 403);
  const t = await call("teacher", { code: process.env.TEACHER_CODE });
  const state = { answers: { 1.1: "Test" }, done: { 1.1: true } };
  await call("save", { rev: u.rev, state }, u.cookie);
  await call("save", { rev: u.rev, state: {} }, u.cookie, 409);
  const device = await call("login");
  assert.deepEqual(device.state, state);
  assert.equal((await call("list", {}, t.cookie)).people.length, 1);
  const other = await call("teacher", {
    code: process.env.TEACHER_CODE,
    group: "BK-2",
  });
  assert.equal((await call("list", {}, other.cookie)).people.length, 0);
  await call("remove", { target: base.name }, other.cookie, 400);
  await call("clear", {}, t.cookie);
  assert.deepEqual((await call("me", {}, device.cookie)).state, {});
  await call("password", { target: base.name, password: "new-pass" }, t.cookie);
  await call("me", {}, u.cookie, 401);
  await call("login", {}, "", 401);
  await call("login", { password: "new-pass" });
  await call("reset", { target: base.name }, t.cookie);
  await call("remove", { target: base.name }, t.cookie);
  assert.equal((await call("list", {}, t.cookie)).people.length, 0);
  await call("logout", {}, t.cookie);
} finally {
  await srv.stop();
  await rm(directory, { recursive: true, force: true });
}
