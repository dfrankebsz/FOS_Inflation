import { getStore } from "@netlify/blobs";
import { randomBytes, createHash, timingSafeEqual, scrypt } from "node:crypto";
import { promisify } from "node:util";
const hash = (x) => createHash("sha256").update(x).digest("hex");
const equal = (x, y) =>
  timingSafeEqual(Buffer.from(hash(x)), Buffer.from(hash(y)));
const token = () => randomBytes(32).toString("hex");
const derive = async (p, s) =>
  (await promisify(scrypt)(p, s, 64, { N: 32768, maxmem: 67108864 })).toString(
    "hex",
  );
const cookie = "__Host-kurs";
const reply = (body, status = 200, value) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(value !== undefined
        ? {
            "Set-Cookie":
              cookie +
              "=" +
              value +
              "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
              (value ? 43200 : 0),
          }
        : {}),
    },
  });
const err = (error, n = 400) => reply({ error }, n);
const valid = (x) =>
  typeof x === "string" &&
  /^[\p{L}\p{N}._ -]{1,32}$/u.test(x) &&
  x.trim().length;
const normalize = (x) => x.trim().normalize("NFC").toLowerCase();
export default async function handle(req, ctx) {
  try {
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== new URL(req.url).origin ||
      req.headers.get("content-type") !== "application/json"
    )
      return err("Anfrage abgelehnt.", 403);
    const raw = await req.text();
    if (raw.length > 450000) return err("Zu viele Daten.");
    const { action, group, name, password, code, state, rev, target } =
      JSON.parse(raw);
    const db = getStore({ name: "preiswerk-v1", consistency: "strong" });
    const read = (k) => db.getWithMetadata(k, { type: "json" });
    const store = async (k, d, old) =>
      (
        await db.setJSON(
          k,
          d,
          old ? { onlyIfMatch: old.etag } : { onlyIfNew: true },
        )
      ).modified;
    const conflict = () =>
      err(
        "Anderer Speicherstand vorhanden. Sichern Sie Ihre Antworten als PDF und laden Sie die Seite neu.",
        409,
      );
    const secret = process.env.TEACHER_CODE;
    const passwordOK =
      typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 160;
    if (["register", "login", "teacher"].includes(action)) {
      if (!valid(group)) return err("Bitte prüfen Sie die Klassenbezeichnung.");
      const g = normalize(group),
        teacher = action === "teacher";
      const limit =
        "limit/" + hash((ctx.ip || "local") + Math.floor(Date.now() / 300000));
      const n = await read(limit);
      if (n?.data >= 180)
        return err(
          "Zu viele Anmeldungen. Versuchen Sie es später erneut.",
          429,
        );
      await store(limit, (n?.data || 0) + 1, n);
      if (
        teacher &&
        (!secret || typeof code !== "string" || !equal(code, secret))
      )
        return err("Lehrkraftcode ungültig oder nicht eingerichtet.", 403);
      if (!teacher && (!valid(name) || !passwordOK))
        return err(
          "Nutzen Sie einen Nicknamen und 8 bis 160 Zeichen als Passwort.",
        );
      const key = teacher
        ? "staff/" + token()
        : "users/" + hash(g) + "/" + hash(normalize(name));
      const prev = await read(key);
      let u = prev?.data;
      if (action === "register") {
        if (prev) return err("Dieser Nickname ist in der Klasse vergeben.");
        const salt = token();
        u = {
          name: name.trim(),
          g,
          salt,
          pw: await derive(password, salt),
          rev: token(),
          state: {},
          sessions: [],
        };
      } else if (teacher)
        u = { teacher: true, g, proof: hash(secret), sessions: [] };
      else if (!equal(await derive(password, u?.salt || token()), u?.pw || ""))
        return err("Klasse, Name oder Passwort stimmt nicht.", 401);
      const id = token();
      u.sessions = [
        ...u.sessions.filter((s) => s.until > Date.now()).slice(-6),
        { id: hash(id), until: Date.now() + 43200000 },
      ];
      if (!(await store(key, u, prev))) return conflict();
      return reply(
        { name: u.name, g, teacher, state: u.state, rev: u.rev },
        200,
        key + ":" + id,
      );
    }
    const val =
      (req.headers.get("cookie") || "")
        .split(";")
        .map((x) => x.trim())
        .find((x) => x.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) || "";
    if (
      !/^(staff\/[a-f0-9]{64}|users\/[a-f0-9]{64}\/[a-f0-9]{64}):[a-f0-9]{64}$/.test(
        val,
      )
    )
      return err("Bitte melden Sie sich an.", 401);
    const [key, id] = val.split(":"),
      prev = await read(key),
      u = prev?.data;
    if (
      !u?.sessions.some((s) => s.id === hash(id) && s.until > Date.now()) ||
      (u.teacher && (!secret || u.proof !== hash(secret)))
    )
      return err("Bitte melden Sie sich erneut an.", 401);
    if (action === "logout") {
      if (u.teacher) await db.delete(key);
      else {
        u.sessions = u.sessions.filter((s) => s.id !== hash(id));
        if (!(await store(key, u, prev))) return conflict();
      }
      return reply({}, 200, "");
    }
    if (action === "me")
      return reply({
        name: u.name,
        g: u.g,
        teacher: !!u.teacher,
        state: u.state,
        rev: u.rev,
      });
    if (!u.teacher) {
      if (
        action !== "save" ||
        !state ||
        typeof state !== "object" ||
        Array.isArray(state)
      )
        return err("Unzulässig.", 403);
      if (rev !== u.rev) return conflict();
      u.state = state;
      u.rev = token();
      return (await store(key, u, prev)) ? reply({ rev: u.rev }) : conflict();
    }
    const prefix = "users/" + hash(u.g) + "/";
    if (["list", "clear"].includes(action)) {
      const { blobs } = await db.list({ prefix });
      const people = [];
      for (let i = 0; i < blobs.length; i += 8)
        await Promise.all(
          blobs.slice(i, i + 8).map(async ({ key: k }) => {
            const old = await read(k);
            if (!old) return;
            const d = old.data;
            if (action === "clear") {
              d.state = {};
              d.rev = token();
              if (!(await store(k, d, old))) throw Error();
            }
            const { answers, done, ratings, checked } = d.state;
            people.push({
              name: d.name,
              attempts: Object.keys(answers || {}),
              done,
              ratings,
              checked,
            });
          }),
        );
      return reply({ people });
    }
    if (!valid(target)) return err("Ungültiger Name.");
    const k = prefix + hash(normalize(target)),
      old = await read(k);
    if (!old) return err("Konto fehlt.");
    const d = old.data;
    if (action === "remove") await db.delete(k);
    else {
      if (action === "reset") {
        d.state = {};
        d.rev = token();
      } else if (action === "password" && passwordOK) {
        d.salt = token();
        d.pw = await derive(password, d.salt);
        d.sessions = [];
      } else return err("Prüfen Sie das Passwort oder die Aktion.");
      if (!(await store(k, d, old))) return conflict();
    }
    return reply({});
  } catch {
    return err("Speichervorgang unvollständig. Bitte erneut prüfen.", 500);
  }
}
