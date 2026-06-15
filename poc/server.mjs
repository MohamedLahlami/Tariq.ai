import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { createReadStream, readFileSync } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import { buildCopilotReport } from "./copilot.mjs";
import { parseProofOfDelivery } from "./document-parser.mjs";
import { parseShipmentIntake, REQUIRED_SHIPMENT_FIELDS } from "./intake-parser.mjs";
import { cityLexicon, urgencyLexicon, vehicleLexicon } from "./lexicon.mjs";
import { parseDecimal } from "./utils.mjs";

const execFileAsync = promisify(execFile);
const __dirname = fileURLToPath(new URL(".", import.meta.url));
const projectRoot = resolve(__dirname, "..");

function loadDotEnv() {
  const envPath = resolve(projectRoot, ".env");
  let content = "";

  try {
    content = readFileSync(envPath, "utf8");
  } catch {
    return;
  }

  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      return;
    }

    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]] !== undefined) {
      return;
    }

    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[match[1]] = value;
  });
}

loadDotEnv();

const defaultPort = Number.parseInt(process.env.PORT || "8012", 10);
const maxJsonBytes = 8 * 1024 * 1024;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function jsonResponse(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function normalizeProviderName() {
  return process.env.OPENAI_BASE_URL ? "openai-compatible" : "openai";
}

function modelName() {
  return process.env.OPENAI_MODEL || "gpt-4o-mini";
}

function hasOpenAiConfig() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function safeString(value, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function normalizeConfidence(value, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.max(0, Math.min(0.98, parsed));
}

function canonicalCity(value, fallback = null) {
  const canonical = cityLexicon.canonicalize(value || "");
  return canonical ?? fallback ?? null;
}

function canonicalVehicle(value, fallback = null) {
  const canonical = vehicleLexicon.canonicalize(value || "");
  return canonical ?? fallback ?? null;
}

function canonicalUrgency(value, fallback = "") {
  const canonical = urgencyLexicon.canonicalize(value || "");
  return canonical ?? fallback ?? "";
}

function normalizeDate(value, fallback = null) {
  const raw = safeString(value);
  const iso = raw.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }

  const french = raw.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (french) {
    return `${french[3]}-${french[2].padStart(2, "0")}-${french[1].padStart(2, "0")}`;
  }

  return fallback ?? null;
}

function normalizeAlerts(alerts = []) {
  if (!Array.isArray(alerts)) {
    return [];
  }

  return alerts.slice(0, 6).map((alert) => ({
    field: safeString(alert?.field, "ai"),
    message: safeString(alert?.message, "Point a verifier par l'operateur."),
    severity: ["low", "medium", "high"].includes(alert?.severity) ? alert.severity : "medium",
  }));
}

export function normalizeAiIntakeDraft(rawText, aiDraft, fallback = parseShipmentIntake(rawText)) {
  const candidate = aiDraft && typeof aiDraft === "object" ? aiDraft : {};
  const tonnage = parseDecimal(candidate.tonnage);

  const draft = {
    rawText,
    origin: canonicalCity(candidate.origin, fallback.origin),
    destination: canonicalCity(candidate.destination, fallback.destination),
    shipmentDate: normalizeDate(candidate.shipmentDate, fallback.shipmentDate),
    vehicleType: canonicalVehicle(candidate.vehicleType, fallback.vehicleType),
    tonnage: tonnage ?? fallback.tonnage,
    cargoDescription: safeString(candidate.cargoDescription, fallback.cargoDescription ?? ""),
    urgency: canonicalUrgency(candidate.urgency, fallback.urgency),
    confidenceByField: {
      origin: normalizeConfidence(candidate.confidenceByField?.origin, fallback.confidenceByField?.origin ?? 0),
      destination: normalizeConfidence(
        candidate.confidenceByField?.destination,
        fallback.confidenceByField?.destination ?? 0
      ),
      shipmentDate: normalizeConfidence(
        candidate.confidenceByField?.shipmentDate,
        fallback.confidenceByField?.shipmentDate ?? 0
      ),
      vehicleType: normalizeConfidence(
        candidate.confidenceByField?.vehicleType,
        fallback.confidenceByField?.vehicleType ?? 0
      ),
      tonnage: normalizeConfidence(candidate.confidenceByField?.tonnage, fallback.confidenceByField?.tonnage ?? 0),
      cargoDescription: normalizeConfidence(
        candidate.confidenceByField?.cargoDescription,
        fallback.confidenceByField?.cargoDescription ?? 0
      ),
      urgency: normalizeConfidence(candidate.confidenceByField?.urgency, fallback.confidenceByField?.urgency ?? 0),
    },
    missingFields: [],
    alerts: [...normalizeAlerts(candidate.alerts), ...(fallback.alerts ?? [])],
    aiProvider: `${normalizeProviderName()}:${modelName()}`,
  };

  draft.missingFields = REQUIRED_SHIPMENT_FIELDS.filter((field) => {
    const value = draft[field];
    return value === null || value === undefined || value === "" || value === 0;
  });

  return draft;
}

function listOfStrings(value, fallback = [], maxItems = 4) {
  if (!Array.isArray(value)) {
    return fallback;
  }

  const cleaned = value.map((item) => safeString(item)).filter(Boolean);
  return cleaned.length ? cleaned.slice(0, maxItems) : fallback;
}

function realAiPosture(provider, model) {
  return [
    {
      label: "Mode actif",
      value: "LLM reel branche",
      note: `Generation via ${provider} ${model}. Le matching et les garde-fous restent explicables.`,
    },
    {
      label: "Valeur IA",
      value: "Comprehension + redaction",
      note: "Le modele extrait, synthetise, formule les questions et prepare un message client exploitable.",
    },
    {
      label: "Garde-fous",
      value: "Validation humaine",
      note: "Les champs restent modifiables et la decision transporteur reste controlee par l'operateur.",
    },
    {
      label: "Continuite",
      value: "Service maintenu",
      note: "Si le fournisseur IA ne repond pas, l'application conserve l'analyse metier et signale les champs a verifier.",
    },
  ];
}

export function normalizeAiCopilotReport(aiReport, fallback = buildCopilotReport({})) {
  const provider = normalizeProviderName();
  const model = modelName();
  const candidate = aiReport && typeof aiReport === "object" ? aiReport : {};
  const customerMessage = safeString(candidate.customerMessage, fallback.customerMessage);

  return {
    ...fallback,
    mode: "real-ai",
    provider: `${provider}:${model}`,
    summary: listOfStrings(candidate.summary, fallback.summary, 5),
    questions: listOfStrings(candidate.questions, fallback.questions, 5),
    recommendation: listOfStrings(candidate.recommendation, fallback.recommendation, 5),
    customerMessage: customerMessage || fallback.customerMessage,
    aiPosture: realAiPosture(provider, model),
  };
}

function extractJsonObject(content) {
  if (!content) {
    throw new Error("empty_model_response");
  }

  try {
    return JSON.parse(content);
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("model_response_not_json");
    }

    return JSON.parse(content.slice(start, end + 1));
  }
}

async function callOpenAiJson(messages, { temperature = 0.1, maxTokens = 900 } = {}) {
  if (!hasOpenAiConfig()) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: modelName(),
      temperature,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`openai_http_${response.status}: ${details.slice(0, 300)}`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  return extractJsonObject(content);
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxJsonBytes) {
      throw new Error("request_too_large");
    }

    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function handleIntake(request, response) {
  const body = await readJsonBody(request);
  const rawText = safeString(body.rawText);
  const fallback = parseShipmentIntake(rawText);

  if (!hasOpenAiConfig()) {
    jsonResponse(response, 200, {
      result: fallback,
      provider: "local-rules",
      model: "",
      fallback: true,
      reason: "OPENAI_API_KEY absent",
    });
    return;
  }

  try {
    const aiDraft = await callOpenAiJson(
      [
        {
          role: "system",
          content:
            "Tu es un assistant IA logistique. Extrais uniquement les informations presentes. Reponds en JSON strict, sans markdown.",
        },
        {
          role: "user",
          content: JSON.stringify({
            task: "Extraire une demande de transport routier au Maroc.",
            allowedValues: {
              cities: cityLexicon.options,
              vehicleTypes: vehicleLexicon.options,
              urgencies: urgencyLexicon.options,
            },
            schema: {
              origin: "ville ou null",
              destination: "ville ou null",
              shipmentDate: "YYYY-MM-DD ou null",
              vehicleType: "bache|frigorifique|plateau|fourgon ou null",
              tonnage: "nombre ou null",
              cargoDescription: "texte court",
              urgency: "normal|urgent|critique ou null",
              confidenceByField: "objet avec scores 0..1",
              alerts: "liste {field,message,severity}",
            },
            rawText,
          }),
        },
      ],
      { temperature: 0.05, maxTokens: 700 }
    );

    jsonResponse(response, 200, {
      result: normalizeAiIntakeDraft(rawText, aiDraft, fallback),
      provider: normalizeProviderName(),
      model: modelName(),
    });
  } catch (error) {
    jsonResponse(response, 200, {
      result: fallback,
      provider: "local-rules",
      model: "",
      fallback: true,
      reason: error.message,
    });
  }
}

async function handleCopilot(request, response) {
  const body = await readJsonBody(request);
  const fallback = body.fallback ?? buildCopilotReport(body.context ?? {});

  if (!hasOpenAiConfig()) {
    jsonResponse(response, 200, {
      result: fallback,
      provider: "local-copilot",
      model: "",
      fallback: true,
      reason: "OPENAI_API_KEY absent",
    });
    return;
  }

  try {
    const aiReport = await callOpenAiJson(
      [
        {
          role: "system",
          content:
            "Tu es le copilote IA de Tariq.ai. Tu aides un operateur logistique marocain. Ne promets jamais une decision automatique. Si context.validatedRequest.isValid est vrai, considere la demande validee par l'operateur comme source operationnelle d'autorite apres correction humaine; les faiblesses de l'extraction initiale restent seulement un signal de qualite. Reponds en JSON strict.",
        },
        {
          role: "user",
          content: JSON.stringify({
            task: "Generer la synthese, les questions, le raisonnement et le message client.",
            outputSchema: {
              summary: "3 a 5 phrases courtes",
              questions: "0 a 5 questions operationnelles",
              recommendation: "2 a 5 points de justification",
              customerMessage: "message client professionnel, concis, en francais",
            },
            context: body.context,
            fallback,
          }),
        },
      ],
      { temperature: 0.25, maxTokens: 1000 }
    );

    jsonResponse(response, 200, {
      result: normalizeAiCopilotReport(aiReport, fallback),
      provider: normalizeProviderName(),
      model: modelName(),
    });
  } catch (error) {
    jsonResponse(response, 200, {
      result: fallback,
      provider: "local-copilot",
      model: "",
      fallback: true,
      reason: error.message,
    });
  }
}

function decodeDataUrl(dataUrl) {
  const match = safeString(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error("invalid_data_url");
  }

  return {
    mimeType: match[1],
    buffer: Buffer.from(match[2], "base64"),
  };
}

async function runTesseract(imageBuffer, fileName) {
  const tempDir = await mkdtemp(join(projectRoot, ".tariqai-ocr-"));
  const extension = extname(fileName) || ".png";
  const imagePath = join(tempDir, `document${extension}`);
  const lang = process.env.TESSERACT_LANG || "fra+eng";

  try {
    await writeFile(imagePath, imageBuffer);
    const { stdout } = await execFileAsync("tesseract", [imagePath, "stdout", "-l", lang, "--psm", "6"], {
      timeout: 12000,
      maxBuffer: 1024 * 1024,
    });

    return {
      text: stdout.trim(),
      provider: `tesseract:${lang}`,
    };
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

async function handleOcrImage(request, response) {
  const body = await readJsonBody(request);

  try {
    const { mimeType, buffer } = decodeDataUrl(body.dataUrl);
    if (!mimeType.startsWith("image/")) {
      jsonResponse(response, 400, { text: "", error: "Le fichier n'est pas une image." });
      return;
    }

    const result = await runTesseract(buffer, basename(safeString(body.fileName, "document.png")));
    const parsed = parseProofOfDelivery(result.text);

    jsonResponse(response, 200, {
      ...result,
      parsed,
    });
  } catch (error) {
    jsonResponse(response, 200, {
      text: "",
      provider: "manual-ocr",
      error: `OCR local indisponible: ${error.message}`,
    });
  }
}

async function serveStatic(request, response) {
  const url = new URL(request.url, "http://127.0.0.1");
  const decodedPath = decodeURIComponent(url.pathname);
  const normalizedPath =
    decodedPath === "/" ? "/poc/index.html" : decodedPath.endsWith("/") ? `${decodedPath}index.html` : decodedPath;
  const filePath = resolve(projectRoot, `.${normalizedPath}`);

  if (!filePath.startsWith(projectRoot)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  const fileStat = await stat(filePath).catch(() => null);
  if (!fileStat?.isFile()) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  if (normalizedPath === "/poc/index.html") {
    const html = await readFile(filePath, "utf8");
    const body = Buffer.from(
      html.replace("</head>", '    <script>window.TARIQ_AI_API_ENABLED = true;</script>\n  </head>')
    );

    response.writeHead(200, {
      "Content-Type": mimeTypes[".html"],
      "Content-Length": body.length,
    });

    if (request.method === "HEAD") {
      response.end();
      return;
    }

    response.end(body);
    return;
  }

  response.writeHead(200, {
    "Content-Type": mimeTypes[extname(filePath)] ?? "application/octet-stream",
    "Content-Length": fileStat.size,
  });

  if (request.method === "HEAD") {
    response.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.pipe(response);
}

export function createTariqAiServer() {
  return createServer(async (request, response) => {
    try {
      if (request.method === "POST" && request.url === "/api/ai/intake") {
        await handleIntake(request, response);
        return;
      }

      if (request.method === "POST" && request.url === "/api/ai/copilot") {
        await handleCopilot(request, response);
        return;
      }

      if (request.method === "POST" && request.url === "/api/ocr/image") {
        await handleOcrImage(request, response);
        return;
      }

      if (request.method === "GET" || request.method === "HEAD") {
        await serveStatic(request, response);
        return;
      }

      response.writeHead(405);
      response.end("Method not allowed");
    } catch (error) {
      jsonResponse(response, 500, { error: error.message });
    }
  });
}

export function startServer(port = defaultPort) {
  const server = createTariqAiServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Tariq.ai available at http://127.0.0.1:${port}/poc/`);
    console.log(
      hasOpenAiConfig()
        ? `Real AI mode enabled with ${normalizeProviderName()}:${modelName()}`
        : "OPENAI_API_KEY not set; local analysis mode enabled."
    );
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer();
}
