import "./contact.css";

export function initContact(lock) {
  const modal = document.querySelector("#contact-form");
  const form = modal.querySelector("form");
  const send = form.querySelector("button");
  const status = form.querySelector("output");
  const draft = form.querySelector("a");
  document.querySelector("#write").onclick = () => {
    lock(true);
    modal.showModal();
  };
  modal.querySelector(".close").onclick = () => modal.close();
  modal.onclose = () => lock(false);
  function update() {
    const data = Object.fromEntries(new FormData(form));
    draft.href =
      document.querySelector(".email").href +
      "?" +
      new URLSearchParams({
        subject: "Portfolio enquiry from " + data.name,
        body: data.message + "\n\n" + data.name + "\n" + data.email,
      })
        .toString()
        .replaceAll("+", "%20");
    return data;
  }
  form.oninput = () => {
    update();
    status.textContent = "";
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const data = update();
    if (!data.name.trim() || !data.message.trim()) {
      status.textContent = "Please enter your name and message.";
      return;
    }
    send.disabled = true;
    draft.hidden = true;
    status.textContent = "Preparing message…";
    try {
      const response = await fetch("./api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || !(await response.json()).ok) throw Error();
      status.textContent = "Message accepted. Thanks for getting in touch.";
      form.reset();
    } catch {
      status.textContent =
        "Delivery unconfirmed. You can send this message in your email app.";
      draft.hidden = false;
    } finally {
      send.disabled = false;
    }
  };
  return modal;
}
