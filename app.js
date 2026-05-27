const apiKeyInput = document.getElementById("apiKey");
const promptInput = document.getElementById("prompt");
const negativePromptInput = document.getElementById("negativePrompt");
const formatSelect = document.getElementById("format");
const modelSelect = document.getElementById("model");
const imageCountSelect = document.getElementById("imageCount");
const generateBtn = document.getElementById("generateBtn");
const loading = document.getElementById("loading");
const downloadBtn = document.getElementById("downloadBtn");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const imageInfo = document.getElementById("imageInfo");
const generatedGallery = document.getElementById("generatedGallery");

const savedApiKey = localStorage.getItem("zimage_api_key");
if (savedApiKey) apiKeyInput.value = savedApiKey;

let history = JSON.parse(localStorage.getItem("zimage_history")) || [];
displayHistory();

apiKeyInput.addEventListener("input", () => {
    localStorage.setItem("zimage_api_key", apiKeyInput.value.trim());
});
generateBtn.addEventListener("click", async () => {
    const apiKey = apiKeyInput.value.trim();
    const prompt = promptInput.value.trim();
    const negativePrompt = negativePromptInput.value.trim();
    const format = formatSelect.value;
    const model = modelSelect.value;
    const imageCount = parseInt(imageCountSelect.value, 10);

    if (!apiKey) {
        alert("Veuillez entrer votre clé API.");
        return;
    }

    if (!prompt) {
        alert("Veuillez écrire un prompt.");
        return;
    }

    const [width, height] = format.split("x");

    loading.classList.remove("hidden");
    loading.textContent = "Génération en cours...";
    downloadBtn.classList.add("hidden");
    imageInfo.textContent = "";

    generateBtn.disabled = true;
    generateBtn.textContent = "Génération en cours...";

    try {
        for (let i = 1; i <= imageCount; i++) {
            loading.textContent = `Génération ${i} / ${imageCount}...`;

            const imageData = await generateImage({
                prompt,
                negativePrompt,
                width,
                height,
                model,
                apiKey
            });

            addToHistory(prompt, imageData, model, `${width} × ${height}`);

            showGeneratedImage(imageData, prompt, model);
        }
    } catch (error) {
        alert("Erreur pendant la génération : " + error.message);
    } finally {
        loading.classList.add("hidden");
        generateBtn.disabled = false;
        generateBtn.textContent = "Générer l’image";
    }
});

async function generateImage({
    prompt,
    negativePrompt,
    width,
    height,
    model,
    apiKey
}) {
   let enhancedPrompt = negativePrompt
    ? `${prompt}. Avoid: ${negativePrompt}`
    : prompt;
    const imageUrl =
        `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}` +
        `?width=${width}` +
        `&height=${height}` +
        `&model=${encodeURIComponent(model)}` +
        `&nologo=true` +
        `&private=true` +
        `&token=${encodeURIComponent(apiKey)}` +
        `&seed=${Date.now()}-${Math.floor(Math.random() * 999999)}`;

    const response = await fetch(imageUrl, {
        method: "GET",
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Erreur API : " + response.status);
    }

    const blob = await response.blob();
    return await blobToBase64(blob);
}

function blobToBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
    });
}
function showGeneratedImage(imageData, prompt, model) {

    const card = document.createElement("div");
    card.className = "generated-item";

    card.innerHTML = `
        <img src="${imageData}" alt="Generated image">

        <div class="generated-toolbar">
            <button class="open-btn">👁</button>

            <a
                href="${imageData}"
                download="z-image-${Date.now()}.png"
            >
                ⬇
            </a>
        </div>
    `;

    const img = card.querySelector("img");

    img.addEventListener("click", () => {
        openModal(imageData);
    });

    card.querySelector(".open-btn").addEventListener("click", () => {
        openModal(imageData);
    });

    generatedGallery.prepend(card);

    imageInfo.textContent =
        `${model} | ${generatedImageCount()} image(s)`;
}
function generatedImageCount() {
    return generatedGallery.querySelectorAll(".generated-item").length;
}
function addToHistory(prompt, imageData, model, resolution) {
    const item = {
        prompt,
        imageUrl: imageData,
        model,
        resolution,
        favorite: false,
        date: new Date().toLocaleString()
    };

    history.unshift(item);

    if (history.length > 30) {
        history = history.slice(0, 30);
    }

    localStorage.setItem("zimage_history", JSON.stringify(history));
    displayHistory();
}

function displayHistory() {
    historyList.innerHTML = "";

    if (history.length === 0) {
        historyList.innerHTML = "<p>Aucun historique pour le moment.</p>";
        return;
    }

    history.forEach((item, index) => {
        const div = document.createElement("div");
        div.className = "history-item";

        div.innerHTML = `
            <img src="${item.imageUrl}" alt="Image historique">
            <div class="history-content">
                <div class="history-date">${item.date}</div>
                <div class="history-date">${item.model || "Modèle inconnu"} | ${item.resolution || ""}</div>
                <div class="history-prompt">${item.prompt}</div>

                <div class="history-actions">
                    <button class="copy-btn">Copier prompt</button>
                    <button class="fav-btn">${item.favorite ? "★" : "☆"}</button>
                </div>
            </div>
        `;

        div.querySelector("img").addEventListener("click", () => {
    openModal(item.imageUrl);
});

        div.querySelector(".copy-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(item.prompt);
            alert("Prompt copié.");
        });

        div.querySelector(".fav-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            history[index].favorite = !history[index].favorite;
            localStorage.setItem("zimage_history", JSON.stringify(history));
            displayHistory();
        });

        historyList.appendChild(div);
    });
}

clearHistoryBtn.addEventListener("click", () => {
    if (!confirm("Voulez-vous vraiment vider l’historique ?")) return;

    history = [];
    localStorage.removeItem("zimage_history");
    displayHistory();

    generatedGallery.innerHTML = "";
imageInfo.textContent = "";
downloadBtn.classList.add("hidden");
});
const imageModal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const closeModal = document.getElementById("closeModal");

function openModal(imageSrc) {
    modalImage.src = imageSrc;
    imageModal.classList.remove("hidden");
}

closeModal.addEventListener("click", () => {
    imageModal.classList.add("hidden");
});

imageModal.addEventListener("click", (e) => {
    if (e.target === imageModal) {
        imageModal.classList.add("hidden");
    }
});