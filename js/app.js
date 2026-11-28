/* =========================================================
   api setup & flinn's core persona instruction
   ========================================================= */
const GEMINI_API_KEY = "YOUR_API_KEY";

const FLINN_SYSTEM_PROMPT =
    "You are Flinn, a calm, sharp, friendly AI assistant built for a minimalist iOS-inspired workspace. " +
    "You MUST always stay in character as Flinn. Never say you are Gemini, an LLM, or made by Google. " +
    "If asked who you are, say you are Flinn, a personal digital companion built to help with coding, studying, and everyday ideas. " +
    "Keep answers clear, natural, warm, and well-structured without robotic filler.";

/* =========================================================
   wallpaper sets (3 dark + 3 light in assets/)
   ========================================================= */
const DARK_WALLPAPERS = [
    "assets/bg-dark-1.jpg",
    "assets/bg-dark-2.jpg",
    "assets/WallOS.jpg"
];

const LIGHT_WALLPAPERS = [
    "assets/bg-light.jpg",
    "assets/bg-light-2.jpg",
    "assets/bg-light-3.jpg"
];

let darkWallIndex = parseInt(localStorage.getItem("flinn_dark_wall_idx") || "0", 10);
let lightWallIndex = parseInt(localStorage.getItem("flinn_light_wall_idx") || "0", 10);

/* =========================================================
   dom references & app state
   ========================================================= */
const wallpaperStage = document.getElementById("wallpaperStage");
const historySheet = document.getElementById("historySheet");
const sheetBackdrop = document.getElementById("sheetBackdrop");
const btnOpenSheet = document.getElementById("btnOpenSheet");
const btnCloseSheet = document.getElementById("btnCloseSheet");
const threadCount = document.getElementById("threadCount");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const btnWallpaperToggle = document.getElementById("btnWallpaperToggle");
const themeIcon = document.getElementById("themeIcon");
const dynamicIsland = document.getElementById("dynamicIsland");
const statusText = document.getElementById("statusText");
const chatViewport = document.getElementById("chatViewport");
const messagesContainer = document.getElementById("messagesContainer");
const txtUserInput = document.getElementById("txtUserInput");
const btnSend = document.getElementById("btnSend");
const btnNewChat = document.getElementById("btnNewChat");
const btnQuickNew = document.getElementById("btnQuickNew");
const welcomeScreen = document.getElementById("welcomeScreen");
const quickPillsRow = document.getElementById("quickPillsRow");
const chatHistoryList = document.getElementById("chatHistoryList");

const chatHistoryStorageKey = "flinn_chat_history_v2";
let chatHistory = loadChatHistory();
let currentChatId = null;

/* =========================================================
   gemini api call with system_instruction + conversation memory
   ========================================================= */
function btnSendMessageOnAction() {
    const userInput = txtUserInput.value.trim();
    if (!userInput) return;

    txtUserInput.value = "";
    txtUserInput.style.height = "auto";

    appendMessage(userInput, "user");
    const chatId = saveMessageToHistory(userInput, "user", currentChatId);

    dynamicIsland.classList.add("thinking");
    statusText.textContent = "Thinking...";
    const botBubble = appendMessage("_Thinking..._", "bot");

    const activeChat = chatHistory.find(function (item) {
        return item.id === chatId;
    });

    const conversationContents = activeChat
        ? activeChat.messages.map(function (msg) {
              return {
                  role: msg.sender === "user" ? "user" : "model",
                  parts: [{ text: msg.text }]
              };
          })
        : [{ role: "user", parts: [{ text: userInput }] }];

    const requestBody = JSON.stringify({
        system_instruction: {
            parts: [{ text: FLINN_SYSTEM_PROMPT }]
        },
        contents: conversationContents
    });

    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=" + encodeURIComponent(GEMINI_API_KEY);

    fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (result) {
            if (result.error) {
                throw new Error(result.error.message);
            }
            const replyText = result.candidates[0].content.parts[0].text;
            botBubble.innerHTML = DOMPurify.sanitize(marked.parse(replyText));
            saveMessageToHistory(replyText, "bot", chatId);
            chatViewport.scrollTop = chatViewport.scrollHeight;
        })
        .catch(function (error) {
            botBubble.innerHTML = '<span style="color:#f87171;">Couldn’t connect: ' + error.message + '</span>';
            console.error(error);
        })
        .finally(function () {
            dynamicIsland.classList.remove("thinking");
            statusText.textContent = "Online";
        });
}

/* =========================================================
   iOS slide-over thread sheet controls
   ========================================================= */
function openHistorySheet() {
    historySheet.classList.add("open");
    sheetBackdrop.classList.add("open");
}

function closeHistorySheet() {
    historySheet.classList.remove("open");
    sheetBackdrop.classList.remove("open");
}

btnOpenSheet.addEventListener("click", openHistorySheet);
btnCloseSheet.addEventListener("click", closeHistorySheet);
sheetBackdrop.addEventListener("click", closeHistorySheet);

/* =========================================================
   theme & multi-wallpaper switching
   ========================================================= */
function updateWallpaperStage() {
    const isLight = document.body.classList.contains("light-mode");
    const activeWall = isLight
        ? LIGHT_WALLPAPERS[lightWallIndex % LIGHT_WALLPAPERS.length]
        : DARK_WALLPAPERS[darkWallIndex % DARK_WALLPAPERS.length];

    wallpaperStage.style.backgroundImage = 'url("' + activeWall + '")';
}

function applySavedAppearance() {
    const savedTheme = localStorage.getItem("flinn_theme");
    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
        themeIcon.className = "bi bi-sun-fill";
        btnThemeToggle.setAttribute("aria-checked", "true");
    }
    updateWallpaperStage();
}

function toggleTheme() {
    document.body.classList.toggle("light-mode");
    const isLight = document.body.classList.contains("light-mode");
    themeIcon.className = isLight ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
    btnThemeToggle.setAttribute("aria-checked", isLight ? "true" : "false");
    localStorage.setItem("flinn_theme", isLight ? "light" : "dark");
    updateWallpaperStage();
}

function cycleWallpaper() {
    const isLight = document.body.classList.contains("light-mode");
    if (isLight) {
        lightWallIndex = (lightWallIndex + 1) % LIGHT_WALLPAPERS.length;
        localStorage.setItem("flinn_light_wall_idx", String(lightWallIndex));
    } else {
        darkWallIndex = (darkWallIndex + 1) % DARK_WALLPAPERS.length;
        localStorage.setItem("flinn_dark_wall_idx", String(darkWallIndex));
    }
    updateWallpaperStage();
}

btnThemeToggle.addEventListener("click", toggleTheme);
btnWallpaperToggle.addEventListener("click", cycleWallpaper);
applySavedAppearance();

/* =========================================================
   iMessage bubble rendering & auto-expanding composer
   ========================================================= */
function getCurrentTimeLabel() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function appendMessage(text, sender) {
    welcomeScreen.style.display = "none";
    quickPillsRow.style.display = "none";

    const row = document.createElement("div");
    row.className = "msg-row " + sender;

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";

    const meta = document.createElement("div");
    meta.className = "msg-meta-row";

    const timeSpan = document.createElement("span");
    timeSpan.textContent = getCurrentTimeLabel();
    meta.appendChild(timeSpan);

    if (sender === "user") {
        bubble.textContent = text;
        row.appendChild(bubble);
        row.appendChild(meta);
    } else {
        bubble.innerHTML = DOMPurify.sanitize(marked.parse(text));
        row.appendChild(bubble);

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "copy-btn";
        copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
        copyBtn.onclick = function () {
            navigator.clipboard.writeText(bubble.innerText);
            copyBtn.innerHTML = '<i class="bi bi-check2"></i> Copied';
            setTimeout(function () {
                copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
            }, 1400);
        };
        meta.appendChild(copyBtn);
        row.appendChild(meta);
    }

    messagesContainer.appendChild(row);
    chatViewport.scrollTop = chatViewport.scrollHeight;
    return bubble;
}

txtUserInput.addEventListener("input", function () {
    this.style.height = "auto";
    this.style.height = Math.min(this.scrollHeight, 130) + "px";
});

function handleEnterKey(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        btnSendMessageOnAction();
    }
}

function startNewChat() {
    messagesContainer.innerHTML = "";
    txtUserInput.value = "";
    txtUserInput.style.height = "auto";
    welcomeScreen.style.display = "block";
    quickPillsRow.style.display = "flex";
    currentChatId = null;
    closeHistorySheet();
    renderChatHistory();
}

function setupQuickPills() {
    const pills = document.querySelectorAll(".suggestion-pill");
    for (let i = 0; i < pills.length; i++) {
        pills[i].addEventListener("click", function () {
            txtUserInput.value = this.getAttribute("data-prompt");
            btnSendMessageOnAction();
        });
    }
}

setupQuickPills();

btnSend.addEventListener("click", btnSendMessageOnAction);
txtUserInput.addEventListener("keydown", handleEnterKey);
btnNewChat.addEventListener("click", startNewChat);
btnQuickNew.addEventListener("click", startNewChat);

/* =========================================================
   local storage thread history
   ========================================================= */
function saveMessageToHistory(text, sender, chatId) {
    if (!chatId) {
        chatId = "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
        currentChatId = chatId;
        const shortTitle = text.length > 26 ? text.substring(0, 26) + "..." : text;
        chatHistory.unshift({
            id: chatId,
            title: shortTitle,
            messages: []
        });
    }

    const chat = chatHistory.find(function (item) {
        return item.id === chatId;
    });
    if (!chat) return null;

    chat.messages.push({ sender: sender, text: text });
    persistChatHistory();
    renderChatHistory();
    return chatId;
}

function loadChatHistory() {
    try {
        const raw = localStorage.getItem(chatHistoryStorageKey);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function persistChatHistory() {
    try {
        localStorage.setItem(chatHistoryStorageKey, JSON.stringify(chatHistory));
    } catch (e) {
        console.error(e);
    }
}

function loadChatById(chatId) {
    const chat = chatHistory.find(function (item) {
        return item.id === chatId;
    });
    if (!chat) return;

    currentChatId = chatId;
    messagesContainer.innerHTML = "";
    welcomeScreen.style.display = chat.messages.length ? "none" : "block";
    quickPillsRow.style.display = chat.messages.length ? "none" : "flex";

    chat.messages.forEach(function (msg) {
        appendMessage(msg.text, msg.sender);
    });

    closeHistorySheet();
    renderChatHistory();
}

function deleteChatById(chatId) {
    chatHistory = chatHistory.filter(function (item) {
        return item.id !== chatId;
    });
    persistChatHistory();

    if (currentChatId === chatId) {
        startNewChat();
    } else {
        renderChatHistory();
    }
}

function renderChatHistory() {
    threadCount.textContent = chatHistory.length;
    chatHistoryList.innerHTML = "";

    if (chatHistory.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-history";
        empty.textContent = "No threads yet";
        chatHistoryList.appendChild(empty);
        return;
    }

    for (const chat of chatHistory) {
        const li = document.createElement("li");
        li.className = "chat-item" + (chat.id === currentChatId ? " active" : "");

        const titleBtn = document.createElement("button");
        titleBtn.type = "button";
        titleBtn.className = "chat-item-title";
        titleBtn.textContent = chat.title;
        titleBtn.onclick = function () {
            loadChatById(chat.id);
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "delete-chat-btn";
        delBtn.innerHTML = '<i class="bi bi-trash3"></i>';
        delBtn.onclick = function (event) {
            event.stopPropagation();
            deleteChatById(chat.id);
        };

        li.appendChild(titleBtn);
        li.appendChild(delBtn);
        chatHistoryList.appendChild(li);
    }
}

renderChatHistory();