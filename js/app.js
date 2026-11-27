/* =========================================================
   gemini api calling section **must be studies clearly**
   ========================================================= */
function btnSendMessageOnAction() {
    let userInput = txtUserInput.value.trim();
    if (!userInput) return;

    txtUserInput.value = "";
    appendMessage(userInput, "user");
    const chatId = saveMessageToHistory(userInput, "user", currentChatId);

    statusBadge.classList.add("thinking");
    statusText.textContent = "Thinking...";
    const botBubble = appendMessage("_Flinn is thinking..._", "bot");

    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");
    // Replace 'YOUR_API_KEY' with your actual API key. Make sure to keep it secure and do not expose it in client-side code for production.
    myHeaders.append("Authorization", "Bearer YOUR_API_KEY");

    const raw = JSON.stringify({
        "contents": [
            {
                "parts": [
                    {
                        "text": userInput
                    }
                ]
            }
        ]
    });

    const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow"
    };

    fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", requestOptions)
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
            botBubble.innerHTML = '<span style="color:#f87171;">Error: ' + error.message + '</span>';
            console.error(error);
        })
        .finally(function () {
            statusBadge.classList.remove("thinking");
            statusText.textContent = "Ready";
        });
}

/* =========================================================
   referencing the html elements to alter their properties and event handlers
   ========================================================= */
const sidebar = document.getElementById("sidebar");
const btnToggleSidebar = document.getElementById("btnToggleSidebar");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const themeIcon = document.getElementById("themeIcon");
const statusBadge = document.getElementById("statusBadge");
const statusText = document.getElementById("statusText");
const chatViewport = document.getElementById("chatViewport");
const messagesContainer = document.getElementById("messagesContainer");
const txtUserInput = document.getElementById("txtUserInput");
const btnSend = document.getElementById("btnSend");
const btnNewChat = document.getElementById("btnNewChat");
const welcomeScreen = document.getElementById("welcomeScreen");
const chatHistoryList = document.getElementById("chatHistoryList");
const chatHistoryStorageKey = "flinn_chat_history";
let chatHistoryStorageWarning = null;
let chatHistory = loadChatHistory();
let currentChatId = null;

/* =========================================================
   side-bar handling section
   ========================================================= */
function toggleSidebar() {
    sidebar.classList.toggle("collapsed");
}

btnToggleSidebar.addEventListener("click", toggleSidebar);

/* =========================================================
   theme handling section with pill toggle
   ========================================================= */
function applySavedTheme() {
    const savedTheme = localStorage.getItem("flinn_theme");
    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
        themeIcon.className = "bi bi-sun-fill";
}
}

function toggleTheme() {
    document.body.classList.toggle("light-mode");
    const islight = document.body.classList.contains("light-mode");

    if (islight) {
        themeIcon.className = "bi bi-sun-fill";
        localStorage.setItem("flinn_theme", "light");
    } else {
        themeIcon.className = "bi bi-moon-stars-fill";
        localStorage.setItem("flinn_theme", "dark");
    }
}

btnThemeToggle.addEventListener("click", toggleTheme);
applySavedTheme();

/* =========================================================
   messaging section : for chatbot responses and user input bubbles
   ========================================================= */
function appendMessage(text, sender) {
    welcomeScreen.style.display = "none";
    const row = document.createElement("div");
    row.className = "msg-row " + sender;

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";

    if (sender === "user") {
        bubble.textContent = text;
        row.appendChild(bubble);
    } else {
        bubble.innerHTML = DOMPurify.sanitize(marked.parse(text));
        row.appendChild(bubble);

        const copyBtn = document.createElement("button");
        copyBtn.className = "copy-btn";
        copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
        copyBtn.onclick = function () {
            navigator.clipboard.writeText(bubble.innerText);
            copyBtn.innerHTML = '<i class="bi bi-check2"></i> Copied';
            setTimeout(function () {
                copyBtn.innerHTML = '<i class="bi bi-clipboard"></i> Copy';
            }, 1500);
        };
        row.appendChild(copyBtn);
    }

    messagesContainer.appendChild(row);
    chatViewport.scrollTop = chatViewport.scrollHeight;
    return bubble;
}

/* =========================================================
   enter key section
   ========================================================= */
function handleEnterKey(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        btnSendMessageOnAction();
    }
}

function startNewChat() {
    messagesContainer.innerHTML = "";
    txtUserInput.value = "";
    welcomeScreen.style.display = "block";
    currentChatId = null;
    renderChatHistory();
}

function setupQuickCards() {
    const cards = document.querySelectorAll(".quick-card");
    for (let i = 0; i < cards.length; i++) {
        cards[i].addEventListener("click", function () {
            txtUserInput.value = this.getAttribute("data-prompt");
            btnSendMessageOnAction();
        });
    }
}

setupQuickCards();

btnSend.addEventListener("click", btnSendMessageOnAction);
txtUserInput.addEventListener("keydown", handleEnterKey);
btnNewChat.addEventListener("click", startNewChat);


/* =========================================================
   runtime chat history management section
   ========================================================= */
function saveMessageToHistory(text, sender, chatId) {
    if (!chatId) {
        chatId = "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
        currentChatId = chatId;
        const shortTitle = text.length > 28 ? text.substring(0, 28) + "..." : text;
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
        const savedHistory = localStorage.getItem(chatHistoryStorageKey);
        if (!savedHistory) return [];

        const parsedHistory = JSON.parse(savedHistory);
        const isValid = Array.isArray(parsedHistory) && parsedHistory.every(function (chat) {
            return chat &&
                typeof chat.id === "string" &&
                typeof chat.title === "string" &&
                Array.isArray(chat.messages) &&
                chat.messages.every(function (message) {
                    return message &&
                        (message.sender === "user" || message.sender === "bot") &&
                        typeof message.text === "string";
                });
        });
        if (!isValid) throw new Error("Saved chat history has an invalid format.");
        return parsedHistory;
    } catch (error) {
        console.error("Could not load saved chat history.", error);
        chatHistoryStorageWarning = "Saved chats could not be loaded from this browser.";
        return [];
    }
}

function persistChatHistory() {
    try {
        localStorage.setItem(chatHistoryStorageKey, JSON.stringify(chatHistory));
        chatHistoryStorageWarning = null;
    } catch (error) {
        console.error("Could not save chat history.", error);
        chatHistoryStorageWarning = "Chat history could not be saved in this browser.";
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
    chat.messages.forEach(function (message) {
        appendMessage(message.text, message.sender);
    });
    renderChatHistory();
}

function deleteChatById(chatId) {
    chatHistory = chatHistory.filter(function (chat) {
        return chat.id !== chatId;
    });
    persistChatHistory();

    if (currentChatId === chatId) {
        startNewChat();
    } else {
        renderChatHistory();
    }
}

function renderChatHistory() {
    chatHistoryList.innerHTML = "";

    if (chatHistoryStorageWarning) {
        const warning = document.createElement("li");
        warning.className = "empty-history history-warning nav-label";
        warning.textContent = chatHistoryStorageWarning;
        chatHistoryList.appendChild(warning);
    }

    if (chatHistory.length === 0) {
        const emptyMessage = document.createElement("li");
        emptyMessage.className = "empty-history nav-label";
        emptyMessage.textContent = "No saved chats yet";
        chatHistoryList.appendChild(emptyMessage);
        return;
    }

    for (const chat of chatHistory) {
        const li = document.createElement("li");
        li.className = "chat-item" + (chat.id === currentChatId ? " active" : "");

        const titleButton = document.createElement("button");
        titleButton.type = "button";
        titleButton.className = "chat-item-title nav-label";
        titleButton.textContent = chat.title;
        titleButton.onclick = function () {
            loadChatById(chat.id);
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "delete-chat-btn nav-label";
        delBtn.setAttribute("aria-label", "Delete " + chat.title);
        delBtn.innerHTML = '<i class="bi bi-trash3"></i>';
        delBtn.onclick = function (event) {
            event.stopPropagation();
            deleteChatById(chat.id);
        };

        li.appendChild(titleButton);
        li.appendChild(delBtn);
        chatHistoryList.appendChild(li);
    }
}

renderChatHistory();