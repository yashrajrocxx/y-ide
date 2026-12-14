/**
 * Universal clipboard copy helper that works across:
 * 1. HTTPS / Localhost (navigator.clipboard)
 * 2. Plain HTTP / LAN IPs like 10.154.202.181 (textarea + execCommand fallback)
 * 3. Mobile browsers (iOS Safari, Android Chrome)
 */
export async function copyToClipboard(text) {
  if (typeof text !== 'string') {
    text = String(text || '');
  }
  if (!text) return false;

  // 1. Modern Async Clipboard API
  if (navigator?.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      console.warn("navigator.clipboard.writeText failed, using fallback:", e);
    }
  }

  // 2. Cross-browser Fallback using off-screen textarea
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    textArea.style.opacity = "0";
    textArea.setAttribute("readonly", "");
    document.body.appendChild(textArea);

    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const success = document.execCommand("copy");
    document.body.removeChild(textArea);
    return success;
  } catch (err) {
    console.error("All copy methods failed:", err);
    return false;
  }
}
