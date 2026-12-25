import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { extractCatalogIds, parseFrontmatter, validateRepo } from "./validate.mjs";

const ROOT = resolve(import.meta.dirname, "..");

test("repository manifests, skills, links, and secret scan pass", () => {
  const result = validateRepo();
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.skills, [
    "leap",
    "leap-product-photos",
    "leap-video-ads",
    "leap-voice-and-music",
  ]);
  assert.ok(result.referencedIds.includes("leap/product-photo@1"));
  assert.ok(result.referencedIds.includes("leap/product-ad@2"));
  assert.ok(result.referencedIds.includes("leap/voice-over@1"));
  assert.ok(result.referencedIds.includes("black-forest-labs/flux-2-pro"));
});

test("validator catches planted secrets, .env files, broken links, and bad frontmatter", () => {
  const scratch = mkdtempSync(join(tmpdir(), "leap-skills-faults-"));
  try {
    cpSync(ROOT, scratch, {
      recursive: true,
      filter: (src) => !src.includes("/.git"),
    });
    writeFileSync(join(scratch, ".env"), "LEAP_API_KEY=placeholder\n");
    const syntheticToken = ["github", "pat", "1234567890123456789012"].join("_");
    writeFileSync(
      join(scratch, "COOKBOOK.md"),
      readFileSync(join(scratch, "COOKBOOK.md"), "utf8") +
        `\nBroken: [nope](does-not-exist.md)\nToken: ${syntheticToken}\n`,
    );
    const res = validateRepo(scratch);
    assert.ok(res.errors.some((e) => e.includes("Forbidden environment file")));
    assert.ok(res.errors.some((e) => e.includes("Broken relative link")));
    assert.ok(res.errors.some((e) => e.includes("GitHub fine-grained token")));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("validator catches a Gemini CLI extension that drifts from the other manifests", () => {
  const scratch = mkdtempSync(join(tmpdir(), "leap-skills-gemini-"));
  try {
    cpSync(ROOT, scratch, {
      recursive: true,
      filter: (src) => !src.includes("/.git"),
    });
    const manifestPath = join(scratch, "gemini-extension.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.version = "0.0.1";
    manifest.mcpServers.leap.url = "https://example.com/mcp";
    manifest.settings[0].sensitive = false;
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    const res = validateRepo(scratch);
    assert.ok(res.errors.some((e) => e.includes("Manifest versions drifted")));
    assert.ok(res.errors.some((e) => e.includes("gemini-extension.json must declare mcpServers.leap")));
    assert.ok(res.errors.some((e) => e.includes("LEAP_API_KEY as a sensitive setting")));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

test("frontmatter parser handles multiline descriptions and rejects invalid lines", () => {
  assert.equal(parseFrontmatter("# No frontmatter"), null);
  assert.equal(parseFrontmatter("---\nnot valid yaml line\n---\n"), null);
  const parsed = parseFrontmatter(
    "---\nname: leap-test\nlicense: MIT\ndescription: Make media\n  with Leap.\n---\n\n# Body\n",
  );
  assert.equal(parsed.name, "leap-test");
  assert.equal(parsed.license, "MIT");
  assert.equal(parsed.description, "Make media with Leap.");
});

test("extractCatalogIds ignores repo and path identifiers", () => {
  const ids = extractCatalogIds(
    "Use `leap/product-photo@1` and `google/veo-3.1-fast`, install `leap-ai/skills`, read `references/models.md`.",
  );
  assert.deepEqual(ids, ["google/veo-3.1-fast", "leap/product-photo@1"]);
});

test("simulated REST contract test covers 3-step media upload, quote, poll, and credential-free download", async () => {
  const workDir = mkdtempSync(join(tmpdir(), "leap-skills-test-"));
  const seenUploadPutHeaders = [];
  const seenDownloadHeaders = [];

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const host = `http://127.0.0.1:${server.address().port}`;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = Buffer.concat(chunks).toString("utf8");

    if (req.method === "POST" && url.pathname === "/v1/uploads") {
      assert.equal(req.headers["x-api-key"], "test_key_only");
      const body = JSON.parse(rawBody);
      assert.deepEqual(Object.keys(body).sort(), ["bytes", "content_type", "filename"]);
      assert.equal(typeof body.bytes, "number");
      assert.ok(body.bytes > 0);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          id: "upl_123",
          upload_url: `${host}/signed-upload/upl_123`,
          upload_headers: {
            "x-api-version": "7",
            "x-vercel-blob-access": "public",
            "x-content-type": "video/mp4",
          },
        }),
      );
      return;
    }
    if (req.method === "PUT" && url.pathname === "/signed-upload/upl_123") {
      seenUploadPutHeaders.push(req.headers);
      res.writeHead(200);
      res.end();
      return;
    }
    if (req.method === "POST" && url.pathname === "/v1/uploads/upl_123/complete") {
      assert.equal(req.headers["x-api-key"], "test_key_only");
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ id: "file_video_123" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/v1/quotes") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ object: "quote", cost_usd: "0.05", hold_usd: "0.05" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/v1/generations") {
      assert.ok(req.headers["idempotency-key"]);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ id: "gen_123", status: "running", output: [] }));
      return;
    }
    if (req.method === "GET" && url.pathname === "/v1/generations/gen_123") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          id: "gen_123",
          status: "succeeded",
          cost_usd: "0.05",
          studio_url: "https://app.tryleap.ai/runs/gen_123",
          output: [{ url: `${host}/signed/result.mp4` }],
        }),
      );
      return;
    }
    if (req.method === "GET" && url.pathname === "/signed/result.mp4") {
      seenDownloadHeaders.push(req.headers);
      res.writeHead(200, { "content-type": "video/mp4" });
      res.end(Buffer.from("00000018667479706d703432", "hex"));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    // 3-step upload (video/audio) matching live createUploadInput schema (`bytes`, exact headers)
    const videoBytes = Buffer.from("fake-video-1");
    const initRes = await fetch(`${base}/v1/uploads`, {
      method: "POST",
      headers: { "x-api-key": "test_key_only", "content-type": "application/json" },
      body: JSON.stringify({ filename: "clip.mp4", content_type: "video/mp4", bytes: videoBytes.length }),
    });
    assert.equal(initRes.status, 200);
    const init = await initRes.json();
    const putRes = await fetch(init.upload_url, {
      method: "PUT",
      headers: init.upload_headers,
      body: videoBytes,
    });
    assert.equal(putRes.status, 200);
    assert.equal(seenUploadPutHeaders[0]["x-api-key"], undefined);
    assert.equal(seenUploadPutHeaders[0]["x-api-version"], "7");
    assert.equal(seenUploadPutHeaders[0]["x-vercel-blob-access"], "public");
    assert.equal(seenUploadPutHeaders[0]["x-content-type"], "video/mp4");

    const doneRes = await fetch(`${base}/v1/uploads/${init.id}/complete`, {
      method: "POST",
      headers: { "x-api-key": "test_key_only", "content-type": "application/json" },
      body: "{}",
    });
    const fileObj = await doneRes.json();
    assert.equal(fileObj.id, "file_video_123");

    // Quote + generate + poll + download without credentials
    const quote = await (
      await fetch(`${base}/v1/quotes`, {
        method: "POST",
        headers: { "x-api-key": "test_key_only", "content-type": "application/json" },
        body: JSON.stringify({ model: "hkust/mmaudio-v2", input: { video: fileObj.id, prompt: "rain", duration: 5 } }),
      })
    ).json();
    assert.equal(quote.cost_usd, "0.05");

    const created = await (
      await fetch(`${base}/v1/generations`, {
        method: "POST",
        headers: {
          "x-api-key": "test_key_only",
          "idempotency-key": crypto.randomUUID(),
          "content-type": "application/json",
        },
        body: JSON.stringify({ model: "hkust/mmaudio-v2", input: { video: fileObj.id, prompt: "rain", duration: 5 } }),
      })
    ).json();

    const finished = await (
      await fetch(`${base}/v1/generations/${created.id}`, {
        headers: { "x-api-key": "test_key_only", prefer: "wait=60" },
      })
    ).json();
    assert.equal(finished.status, "succeeded");

    const outFile = join(workDir, "out.mp4");
    writeFileSync(outFile, Buffer.from(await (await fetch(finished.output[0].url)).arrayBuffer()));
    assert.ok(readFileSync(outFile).length > 0);
    assert.equal(seenDownloadHeaders[0]["x-api-key"], undefined);
    assert.equal(seenDownloadHeaders[0]["authorization"], undefined);
  } finally {
    server.close();
    rmSync(workDir, { recursive: true, force: true });
  }
});
