import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const EXPECTED_SKILLS = [
  "leap",
  "leap-product-photos",
  "leap-video-ads",
  "leap-voice-and-music",
];
const MCP_URL = "https://app.tryleap.ai/api/mcp";
const PUBLIC_MODELS_URL = "https://api.tryleap.ai/v1/public/models";

const SECRET_PATTERNS = [
  { label: "Leap API key", regex: /\bleap_[A-Za-z0-9_-]{16,}\b/g },
  { label: "GitHub classic token", regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { label: "GitHub fine-grained token", regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { label: "Stripe/OpenAI key", regex: /\bsk(?:_live_|_test_|-)[A-Za-z0-9_-]{16,}\b/g },
  { label: "AWS access key", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { label: "Private key block", regex: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g },
];

export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const fields = {};
  let currentKey = null;
  for (const rawLine of match[1].split("\n")) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      fields[currentKey] = kv[2].replace(/^["']|["']$/g, "");
    } else if (currentKey && rawLine.startsWith("  ")) {
      fields[currentKey] = `${fields[currentKey]} ${line.trim()}`.trim();
    } else {
      return null;
    }
  }
  return fields;
}

export function extractCatalogIds(markdown) {
  const ids = new Set();
  const matches = markdown.matchAll(
    /`([a-z0-9-]+\/[a-z0-9._-]+(?:@[0-9]+)?)`/g,
  );
  for (const m of matches) {
    const id = m[1];
    if (
      id.startsWith("leap-ai/") ||
      id.startsWith("skills/") ||
      id.startsWith("references/") ||
      id.startsWith("evals/") ||
      id.startsWith("out/") ||
      id.startsWith("v1/") ||
      id.startsWith("model/") ||
      id.startsWith("image/") ||
      id.startsWith("video/") ||
      id.startsWith("audio/") ||
      id.startsWith("leap/") && id.endsWith(".md")
    ) {
      continue;
    }
    if (id.endsWith(".md") || id.endsWith(".json") || id.endsWith(".mjs")) {
      continue;
    }
    ids.add(id);
  }
  return [...ids].sort();
}

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function checkRelativeLinks(filePath, markdown, root, errors) {
  const stripped = markdown.replace(/```[\s\S]*?```/g, "");
  for (const m of stripped.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const rawTarget = m[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith("http://") ||
      rawTarget.startsWith("https://") ||
      rawTarget.startsWith("mailto:") ||
      rawTarget.startsWith("#")
    ) {
      continue;
    }
    const cleanTarget = rawTarget.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;
    const resolved = resolve(dirname(filePath), cleanTarget);
    if (!existsSync(resolved)) {
      errors.push(
        `Broken relative link "${rawTarget}" in ${relative(root, filePath)}`,
      );
    }
  }
}

export function validateRepo(root = ROOT) {
  const errors = [];
  const referencedIds = new Set();

  // 1. Validate manifests
  const jsonPaths = [
    ".claude-plugin/plugin.json",
    ".claude-plugin/marketplace.json",
    ".mcp.json",
    "mcp.json",
    ".agents/plugins/marketplace.json",
    ".codex-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
    "gemini-extension.json",
    "package.json",
  ];
  const parsed = {};
  for (const rel of jsonPaths) {
    const abs = join(root, rel);
    if (!existsSync(abs)) {
      errors.push(`Missing required manifest: ${rel}`);
      continue;
    }
    try {
      parsed[rel] = JSON.parse(readFileSync(abs, "utf8"));
    } catch (err) {
      errors.push(`Invalid JSON in ${rel}: ${err.message}`);
    }
  }

  // Version presence & consistency across all versioned manifests
  const versionFields = [
    [".claude-plugin/plugin.json", parsed[".claude-plugin/plugin.json"]?.version],
    [".codex-plugin/plugin.json", parsed[".codex-plugin/plugin.json"]?.version],
    [".cursor-plugin/plugin.json", parsed[".cursor-plugin/plugin.json"]?.version],
    ["gemini-extension.json", parsed["gemini-extension.json"]?.version],
    ["package.json", parsed["package.json"]?.version],
  ];
  for (const [file, ver] of versionFields) {
    if (!ver || typeof ver !== "string") {
      errors.push(`Missing version in ${file}`);
    }
  }
  const uniqueVersions = new Set(versionFields.map(([, v]) => v).filter(Boolean));
  if (uniqueVersions.size > 1) {
    errors.push(`Manifest versions drifted: ${[...uniqueVersions].join(", ")}`);
  }

  // Validate relative paths referenced inside manifests
  const claudeIcon = parsed[".claude-plugin/plugin.json"]?.icon;
  if (claudeIcon && !existsSync(resolve(root, claudeIcon))) {
    errors.push(`Missing icon path "${claudeIcon}" in .claude-plugin/plugin.json`);
  }
  for (const entry of parsed[".claude-plugin/marketplace.json"]?.plugins || []) {
    if (entry.source && !existsSync(resolve(root, entry.source))) {
      errors.push(`Missing plugin source "${entry.source}" in .claude-plugin/marketplace.json`);
    }
  }
  for (const entry of parsed[".agents/plugins/marketplace.json"]?.plugins || []) {
    const p = entry.source?.path;
    if (p && !existsSync(resolve(root, p))) {
      errors.push(`Missing plugin path "${p}" in .agents/plugins/marketplace.json`);
    }
  }
  const codexSkills = parsed[".codex-plugin/plugin.json"]?.skills;
  if (codexSkills && !existsSync(resolve(root, codexSkills))) {
    errors.push(`Missing skills path "${codexSkills}" in .codex-plugin/plugin.json`);
  }
  const codexMcp = parsed[".codex-plugin/plugin.json"]?.mcpServers;
  if (typeof codexMcp === "string" && !existsSync(resolve(root, codexMcp))) {
    errors.push(`Missing mcpServers path "${codexMcp}" in .codex-plugin/plugin.json`);
  }
  if (parsed[".cursor-plugin/plugin.json"]?.$schema) {
    errors.push(`.cursor-plugin/plugin.json must not include "$schema"`);
  }

  // MCP server URL & transport types
  if (
    parsed[".mcp.json"]?.mcpServers?.leap?.type !== "http" ||
    parsed[".mcp.json"]?.mcpServers?.leap?.url !== MCP_URL
  ) {
    errors.push(`.mcp.json must declare leap server with type "http" and url "${MCP_URL}"`);
  }
  if (
    parsed["mcp.json"]?.mcpServers?.leap?.type !== "streamable-http" ||
    parsed["mcp.json"]?.mcpServers?.leap?.url !== MCP_URL
  ) {
    errors.push(`mcp.json must declare leap server with type "streamable-http" and url "${MCP_URL}"`);
  }
  const cursorLeap = parsed[".cursor-plugin/plugin.json"]?.mcpServers?.leap;
  if (
    cursorLeap?.url !== MCP_URL ||
    cursorLeap?.headers?.Authorization !== "Bearer ${env:LEAP_API_KEY}"
  ) {
    errors.push(
      `.cursor-plugin/plugin.json must declare mcpServers.leap with url "${MCP_URL}" and Bearer LEAP_API_KEY header`,
    );
  }

  // Gemini CLI has no browser sign-in for Leap, so the extension asks for a
  // key as a sensitive setting and sends it in the header.
  const geminiLeap = parsed["gemini-extension.json"]?.mcpServers?.leap;
  if (
    geminiLeap?.type !== "http" ||
    geminiLeap?.url !== MCP_URL ||
    geminiLeap?.headers?.Authorization !== "Bearer ${LEAP_API_KEY}"
  ) {
    errors.push(
      `gemini-extension.json must declare mcpServers.leap with type "http", url "${MCP_URL}" and Bearer LEAP_API_KEY header`,
    );
  }
  const geminiKey = (parsed["gemini-extension.json"]?.settings || []).find(
    (setting) => setting.envVar === "LEAP_API_KEY",
  );
  if (geminiKey?.sensitive !== true) {
    errors.push(
      `gemini-extension.json must declare LEAP_API_KEY as a sensitive setting`,
    );
  }

  // Required assets & governance files
  for (const rel of [
    "assets/icon.svg",
    "assets/logo.png",
    "README.md",
    "COOKBOOK.md",
    "INSTALL_FOR_AGENTS.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "LICENSE",
    "evals/README.md",
    "evals/scenarios.md",
  ]) {
    const abs = join(root, rel);
    if (!existsSync(abs) || statSync(abs).size === 0) {
      errors.push(`Missing or empty required file: ${rel}`);
    }
  }

  // 2. Validate skills directory & agentskills.io rules
  const skillsDir = join(root, "skills");
  const actualSkills = existsSync(skillsDir)
    ? readdirSync(skillsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  for (const expected of EXPECTED_SKILLS) {
    if (!actualSkills.includes(expected)) {
      errors.push(`Missing expected skill directory: skills/${expected}`);
    }
  }

  for (const dirName of actualSkills) {
    const skillPath = join(skillsDir, dirName, "SKILL.md");
    if (!existsSync(skillPath)) {
      errors.push(`Missing SKILL.md in skills/${dirName}`);
      continue;
    }
    const text = readFileSync(skillPath, "utf8");
    const fm = parseFrontmatter(text);
    if (!fm) {
      errors.push(`Missing or invalid YAML frontmatter in skills/${dirName}/SKILL.md`);
      continue;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.name || "")) {
      errors.push(`Invalid skill name "${fm.name}" in skills/${dirName}/SKILL.md`);
    }
    if (fm.name !== dirName) {
      errors.push(
        `Skill name "${fm.name}" does not match directory "${dirName}"`,
      );
    }
    if (!fm.description || fm.description.length < 30 || fm.description.length > 1024) {
      errors.push(
        `Skill description length invalid in skills/${dirName}/SKILL.md`,
      );
    }
    if (fm.license !== "MIT") {
      errors.push(`Skill license must be "MIT" in skills/${dirName}/SKILL.md`);
    }
    if (!text.includes("input_schema")) {
      errors.push(`skills/${dirName}/SKILL.md must instruct reading input_schema`);
    }
    if (!text.includes("idempotency")) {
      errors.push(`skills/${dirName}/SKILL.md must instruct UUID idempotency keys`);
    }
    if (!text.includes("acceptable-use")) {
      errors.push(`skills/${dirName}/SKILL.md must link Leap acceptable use policy`);
    }
    for (const id of extractCatalogIds(text)) referencedIds.add(id);
  }

  // Also scan references, README, and COOKBOOK for catalog IDs
  for (const rel of [
    "skills/leap/references/models.md",
    "README.md",
    "COOKBOOK.md",
  ]) {
    const abs = join(root, rel);
    if (existsSync(abs)) {
      for (const id of extractCatalogIds(readFileSync(abs, "utf8"))) {
        referencedIds.add(id);
      }
    }
  }

  // 3. Scan every file for forbidden .env files, broken relative links, and secrets
  for (const file of walkFiles(root)) {
    const rel = relative(root, file);
    const base = rel.split("/").pop() || "";
    if (base === ".env" || (base.startsWith(".env.") && base !== ".env.example")) {
      errors.push(`Forbidden environment file present: ${rel}`);
      continue;
    }
    if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".webp")) {
      continue;
    }
    const content = readFileSync(file, "utf8");
    if (file.endsWith(".md")) {
      checkRelativeLinks(file, content, root, errors);
    }
    for (const { label, regex } of SECRET_PATTERNS) {
      if (content.match(regex)) {
        errors.push(`Possible ${label} in ${rel}`);
      }
    }
  }

  return {
    errors,
    skills: actualSkills,
    referencedIds: [...referencedIds].sort(),
  };
}

export async function validateLiveCatalog(ids) {
  const res = await fetch(PUBLIC_MODELS_URL);
  if (!res.ok) {
    throw new Error(`Public models catalog returned HTTP ${res.status}`);
  }
  const payload = await res.json();
  const items = Array.isArray(payload) ? payload : payload.data || [];
  const byId = new Map(items.map((item) => [item.id, item]));
  const missing = [];
  const retired = [];

  for (const id of ids) {
    const entry = byId.get(id);
    if (!entry) {
      missing.push(id);
    } else if (entry.status === "retired") {
      retired.push(id);
    }
  }

  return { totalCatalog: items.length, checked: ids.length, missing, retired };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const live = process.argv.includes("--live");
  const result = validateRepo();

  if (result.errors.length > 0) {
    console.error("Validation failed:");
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `Offline validation passed: ${result.skills.length} skills, ${result.referencedIds.length} catalog IDs referenced, 0 secret findings.`,
  );

  if (live) {
    const liveResult = await validateLiveCatalog(result.referencedIds);
    if (liveResult.missing.length > 0 || liveResult.retired.length > 0) {
      if (liveResult.missing.length > 0) {
        console.error(
          `Missing from live catalog: ${liveResult.missing.join(", ")}`,
        );
      }
      if (liveResult.retired.length > 0) {
        console.error(`Retired in live catalog: ${liveResult.retired.join(", ")}`);
      }
      process.exit(1);
    }
    console.log(
      `Live catalog check passed: all ${liveResult.checked} referenced IDs exist and are active (out of ${liveResult.totalCatalog} public entries).`,
    );
  }
}
