import("./app.mjs")
  .then(({ bootstrapApp }) => bootstrapApp())
  .catch((error) => {
    console.error("Tariq.ai POC failed to start", error);
    const banner = document.createElement("div");
    banner.style.padding = "18px";
    banner.style.margin = "20px";
    banner.style.borderRadius = "16px";
    banner.style.background = "rgba(164, 61, 46, 0.08)";
    banner.style.color = "#a43d2e";
    banner.textContent =
      "Le POC n'a pas pu demarrer. Servez le dossier via un serveur HTTP local et verifiez la console.";
    document.body.prepend(banner);
  });
