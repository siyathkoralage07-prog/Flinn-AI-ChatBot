/* =========================================================
   gemini api calling section **must be studies clearly**
   ========================================================= */
function btnSendMessageOnAction() {
    let userInput = txtUserInput.value.trim();
    if (!userInput) return;

    txtUserInput.value = "";
    appendMessage(userInput, "user");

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
    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        themeIcon.className = "bi bi-moon-stars-fill";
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