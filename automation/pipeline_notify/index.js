const {
  appendJsonLine,
  listFiles,
  paths,
  readJson,
  withRetry,
  writeJsonAtomic,
} = require("../lib/common");
const { generateCopilot } = require("../lib/poc_client");

function buildMessage(item) {
  const carrier = item.matching?.selectedCarrier?.carrier || "transporteur propose";
  const destination = item.extraction?.destination || "destination";
  return [
    `Bonjour, votre livraison vers ${destination} est verifiee.`,
    `Transporteur retenu: ${carrier}.`,
    "La preuve de livraison ne presente pas d'anomalie bloquante.",
  ].join(" ");
}

async function buildMessageWithPoc(config, item) {
  const fallback = {
    customerMessage: buildMessage(item),
  };

  try {
    const copilot = await generateCopilot(
      config,
      {
        intakeDraft: item.extraction,
        validatedRequest: item.extraction,
        selectedCarrier: item.matching?.selectedCarrier,
        proofDraft: item.pod,
        reconciliation: item.pod?.anomalies?.length
          ? { status: "a_verifier", alerts: item.pod.anomalies }
          : { status: "conforme", alerts: [] },
      },
      fallback
    );

    return {
      message: copilot.report?.customerMessage || fallback.customerMessage,
      runtime: copilot.runtime,
    };
  } catch (error) {
    return {
      message: fallback.customerMessage,
      runtime: {
        source: "automation_fallback",
        provider: "automation:template",
        fallback: true,
        reason: error.message,
      },
    };
  }
}

async function processQueueFile(filePath, config) {
  const item = await readJson(filePath);
  if (item.statut !== "verification_complete") {
    return null;
  }

  return withRetry(`notify:${item.id}`, async () => {
    const { message, runtime } = await buildMessageWithPoc(config, item);
    const status = config.NOTIFY_AUTO ? "notification_envoyee" : "notification_preparee";
    const updated = {
      ...item,
      updatedAt: new Date().toISOString(),
      statut: status,
      notification: {
        autoSend: Boolean(config.NOTIFY_AUTO),
        preparedAt: new Date().toISOString(),
        channel: "console-demo",
        message,
        copilotRuntime: runtime,
      },
      history: [
        ...(item.history || []),
        { at: new Date().toISOString(), pipeline: "notify", status },
      ],
    };
    await writeJsonAtomic(filePath, updated);
    console.log(`[automation] notification ${config.NOTIFY_AUTO ? "sent" : "prepared"} for ${item.id}: ${message}`);
    return updated;
  }, async (error) => {
    item.statut = "erreur_permanente";
    item.error = { pipeline: "notify", message: error.message, at: new Date().toISOString() };
    await writeJsonAtomic(filePath, item);
    await appendJsonLine(paths.events, {
      at: new Date().toISOString(),
      level: "error",
      label: "notify:permanent_failure",
      requestId: item.id,
      message: error.message,
    });
  });
}

async function run(config) {
  const files = await listFiles(paths.queue, [".json"]);
  const processed = [];
  for (const filePath of files) {
    const result = await processQueueFile(filePath, config);
    if (result) {
      processed.push(result);
    }
  }
  return processed;
}

module.exports = { run };
