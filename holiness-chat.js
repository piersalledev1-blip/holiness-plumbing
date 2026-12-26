(() => {
  "use strict";
  if (document.getElementById("hp-chat-launcher")) return;

  const endpoint = "https://qiaeyvqnychdqkpuweoi.supabase.co/functions/v1/holiness-chat";
  const whatsapp = "https://wa.me/233249771732";
  const history = [];
  const maxTurns = 8;

  const icon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.8A2.8 2.8 0 0 1 6.8 3h10.4A2.8 2.8 0 0 1 20 5.8v7.4a2.8 2.8 0 0 1-2.8 2.8H10l-4.8 4v-4.2A2.8 2.8 0 0 1 4 13.2V5.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 8.5h8M8 11.5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const launcher = document.createElement("button");
  launcher.id = "hp-chat-launcher";
  launcher.className = "hp-chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "Chat with Holiness Plumbing & Construction");
  launcher.setAttribute("aria-expanded", "false");
  launcher.innerHTML = icon;

  const welcomeMarkup = `
      <div class="hp-chat-welcome">
        <strong>Ask us a question</strong>
        <p>Services, areas we cover, or how to get a quote. For exact quotes, message us on WhatsApp.</p>
        <div class="hp-chat-suggestions">
          <button class="hp-chat-suggestion" type="button">What services do you offer?</button>
          <button class="hp-chat-suggestion" type="button">Do you serve my area?</button>
          <button class="hp-chat-suggestion" type="button">How do I get a quote?</button>
        </div>
      </div>`;

  const panel = document.createElement("section");
  panel.id = "hp-chat-panel";
  panel.className = "hp-chat-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat with Holiness Plumbing & Construction");
  panel.setAttribute("aria-modal", "false");
  panel.hidden = true;
  panel.innerHTML = `
    <header class="hp-chat-header">
      <div class="hp-chat-heading"><strong>Holiness Plumbing</strong><span>AI assistant</span></div>
      <button class="hp-chat-close" type="button" aria-label="Close chat">×</button>
    </header>
    <div class="hp-chat-body" id="hp-chat-body" aria-live="polite" aria-relevant="additions text">${welcomeMarkup}</div>
    <footer class="hp-chat-footer">
      <form class="hp-chat-compose" id="hp-chat-form">
        <textarea class="hp-chat-input" id="hp-chat-input" rows="1" maxlength="1000" placeholder="Type your question" aria-label="Your message"></textarea>
        <button class="hp-chat-send" id="hp-chat-send" type="submit">Send</button>
      </form>
      <div class="hp-chat-meta"><span>AI answers can be wrong. <a class="hp-chat-whatsapp" href="${whatsapp}?text=${encodeURIComponent("Hello Holiness Plumbing & Construction, I have a question about your services.")}" target="_blank" rel="noopener noreferrer">WhatsApp us</a> for a quote.</span><button class="hp-chat-reset" id="hp-chat-reset" type="button">Start over</button></div>
    </footer>`;
  document.body.append(launcher, panel);

  const body = panel.querySelector("#hp-chat-body");
  const form = panel.querySelector("#hp-chat-form");
  const input = panel.querySelector("#hp-chat-input");
  const send = panel.querySelector("#hp-chat-send");
  const close = panel.querySelector(".hp-chat-close");
  const reset = panel.querySelector("#hp-chat-reset");

  function openChat() {
    panel.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute("aria-expanded", "true");
    input.focus();
  }
  function closeChat() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }
  function appendInline(parent, text) {
    // Render a small, safe Markdown subset using DOM text nodes only.
    const tokenPattern = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`)/g;
    let cursor = 0;
    for (const match of text.matchAll(tokenPattern)) {
      if (match.index > cursor) parent.append(document.createTextNode(text.slice(cursor, match.index)));
      const token = match[0];
      let element;
      const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (link) {
        element = document.createElement("a");
        element.textContent = link[1];
        try {
          const url = new URL(link[2]);
          if (url.protocol === "https:" || url.protocol === "http:") {
            element.href = url.href;
            element.target = "_blank";
            element.rel = "noopener noreferrer";
          } else element = document.createTextNode(link[1]);
        } catch { element = document.createTextNode(link[1]); }
      } else if (token.startsWith("**") || token.startsWith("__")) {
        element = document.createElement("strong");
        element.textContent = token.slice(2, -2);
      } else if (token.startsWith("*") || token.startsWith("_")) {
        element = document.createElement("em");
        element.textContent = token.slice(1, -1);
      } else {
        element = document.createElement("code");
        element.textContent = token.slice(1, -1);
      }
      parent.append(element);
      cursor = match.index + token.length;
    }
    if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)));
  }

  function renderAssistantText(node, text) {
    const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    let list = null;
    let listType = null;
    const flushList = () => { list = null; listType = null; };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || /^[-*_]{3,}$/.test(line)) { flushList(); continue; }
      const bullet = line.match(/^(?:[-*+]\s+)(.+)$/);
      const numbered = line.match(/^\d+[.)]\s+(.+)$/);
      if (bullet || numbered) {
        const type = bullet ? "ul" : "ol";
        if (!list || listType !== type) {
          flushList();
          list = document.createElement(type);
          listType = type;
          node.append(list);
        }
        const item = document.createElement("li");
        appendInline(item, (bullet || numbered)[1]);
        list.append(item);
        continue;
      }
      flushList();
      const heading = line.match(/^#{1,6}\s+(.+)$/);
      const block = document.createElement(heading ? "strong" : "p");
      if (heading) block.className = "hp-chat-subheading";
      appendInline(block, (heading ? heading[1] : line).replace(/^>\s?/, ""));
      node.append(block);
    }
  }

  function addMessage(role, text, extraClass = "") {
    const node = document.createElement("div");
    node.className = "hp-chat-message " + role + (extraClass ? " " + extraClass : "");
    if (role === "assistant") renderAssistantText(node, text);
    else node.textContent = text;
    body.appendChild(node);
    body.scrollTop = body.scrollHeight;
    return node;
  }
  function showTyping() {
    const node = document.createElement("div");
    node.className = "hp-chat-typing";
    node.setAttribute("aria-label", "Assistant is responding");
    node.innerHTML = "<i></i><i></i><i></i>";
    body.appendChild(node);
    body.scrollTop = body.scrollHeight;
    return node;
  }
  function resetChat() {
    history.length = 0;
    body.innerHTML = welcomeMarkup;
    input.value = "";
    input.style.height = "36px";
    input.focus();
  }
  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean || send.disabled) return;
    if (history.filter(m => m.role === "user").length >= maxTurns) {
      addMessage("assistant", "This chat has reached its message limit. Start a new chat or contact our team directly on WhatsApp.");
      return;
    }
    const welcome = body.querySelector(".hp-chat-welcome");
    if (welcome) welcome.remove();
    addMessage("user", clean);
    history.push({ role: "user", content: clean });
    input.value = "";
    input.style.height = "36px";
    send.disabled = true;
    const typing = showTyping();
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = response.status === 429
          ? "There have been too many requests. Please wait a moment and try again."
          : response.status === 503
            ? "The assistant is being configured. You can contact our team directly on WhatsApp for now."
            : "The assistant could not respond just now. Please try again or contact us on WhatsApp.";
        throw new Error(message);
      }
      const answer = typeof payload.reply === "string" ? payload.reply.trim() : "";
      if (!answer) throw new Error("The assistant returned an empty response. Please try again.");
      history.push({ role: "assistant", content: answer });
      typing.remove();
      addMessage("assistant", answer);
    } catch (error) {
      typing.remove();
      history.pop();
      addMessage("assistant", error instanceof Error ? error.message : "Something went wrong. Please try again.");
      const link = document.createElement("a");
      link.href = whatsapp + "?text=" + encodeURIComponent("Hello Holiness Plumbing & Construction, I have a question about your services.");
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Chat with us on WhatsApp";
      const last = body.lastElementChild;
      if (last) last.append(" ", link);
    } finally {
      send.disabled = false;
      body.scrollTop = body.scrollHeight;
      input.focus();
    }
  }

  launcher.addEventListener("click", openChat);
  close.addEventListener("click", closeChat);
  reset.addEventListener("click", resetChat);
  form.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(input.value);
  });
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 100) + "px";
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
    if (event.key === "Escape") closeChat();
  });
  body.addEventListener("click", event => {
    const button = event.target.closest(".hp-chat-suggestion");
    if (button) sendMessage(button.textContent);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) closeChat();
  });
})();
