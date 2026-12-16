import earth from "../assets/oneearth.webp";
import aman from "../assets/amanfx.png";
import shield from "../assets/shield.svg";
import resume from "../assets/Manish_Kumar.pdf?url";

export const projects = [
  {
    name: "AmanFX Media",
    category: "Full-Stack Commerce & Adobe CEP",
    image: aman,
    link: "https://www.amanfxmedia.com/",
    description:
      "Full-stack digital store and licensing platform for After Effects plugins with Razorpay/PayPal checkout, entitlements, licence-key issuance, device activation, and a role-gated admin console.",
    highlights: [
      "Built an After Effects panel bridging modern Chromium CEP JavaScript to Adobe’s legacy ES3 ExtendScript engine via IPC.",
      "Fixed timeline shifting by repositioning layers with layer.startTime instead of inPoint (which trimmed footage rather than moving the layer).",
      "Eliminated per-product pricing queries using batched in-memory lookups (getActivePricesForProducts), reducing DB round trips to a single query pattern.",
      "Added Redis-backed sessions and rate limits, a 30s write-through catalogue cache, an upload-time WebP pipeline, hero video compression (21 MB → 724 KB), and a 114-test Vitest suite.",
    ],
    tech: [
      "MERN",
      "Adobe CEP",
      "ExtendScript (ES3)",
      "IPC",
      "Redis",
      "Razorpay",
      "PayPal",
      "Vitest",
    ],
  },
  {
    name: "Shield Agent",
    category: "Browser AI & On-Device Privacy",
    image: shield,
    link: resume,
    action: "Read résumé details ↗",
    description:
      "Privacy-preserving browser automation Chrome extension built on a multi-agent Planner and Navigator architecture that grounds actions in live page DOM and screenshot state.",
    highlights: [
      "Runs on-device PII detection and redaction via ONNX Runtime Web with letterbox image preprocessing before any context reaches the LLM.",
      "Implements a two-tier redaction pipeline that substitutes detected entities with stable placeholders and fails closed when high-risk secrets are found.",
      "Enforces prompt-injection guardrails and structured LLM outputs to constrain agent instructions and make task validation deterministic.",
    ],
    tech: [
      "JavaScript",
      "Chrome Extensions",
      "ONNX Runtime Web",
      "Multi-Agent LLM",
      "PII Redaction",
    ],
  },
  {
    name: "1EARTH Properties",
    category: "Client Web Application",
    image: earth,
    link: "https://oneearthproperties.co.in/",
    description:
      "Production real-estate web application engineered for a client with reusable React components, choreographed Framer Motion transitions, and responsive layouts.",
    highlights: [
      "Designed a modular component architecture to keep property listings, typography, and spacing consistent across views.",
      "Implemented smooth page transitions and motion choreography with Framer Motion tuned for both desktop and mobile viewports.",
    ],
    tech: ["React", "Tailwind CSS", "Framer Motion", "Responsive UI"],
  },
];

export function initProjects(onOpenChange) {
  const dialog = document.querySelector("#project");
  const scroller = dialog.querySelector(".project-scroll");
  const image = dialog.querySelector(".project-hero img");
  const badge = dialog.querySelector(".project-badge");
  const title = dialog.querySelector("h2");
  const lead = dialog.querySelector(".project-lead");
  const highlights = dialog.querySelector(".highlights");
  const stack = dialog.querySelector(".stack");
  const indexEl = dialog.querySelector(".project-index");
  const cta = dialog.querySelector(".project-cta");
  const cards = document.querySelector(".cards");
  let active = 0;

  const renderProject = (index) => {
    active = (index + projects.length) % projects.length;
    const project = projects[active];
    image.src = project.image;
    image.alt = project.name + " project cover";
    badge.textContent =
      String(active + 1).padStart(2, "0") + " · " + project.category;
    title.textContent = project.name;
    lead.textContent = project.description;
    highlights.replaceChildren(
      ...project.highlights.map((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        return li;
      }),
    );
    stack.replaceChildren(
      ...project.tech.map((tag) => {
        const span = document.createElement("span");
        span.className = "stack-pill";
        span.textContent = tag;
        return span;
      }),
    );
    indexEl.textContent =
      String(active + 1).padStart(2, "0") +
      " / " +
      String(projects.length).padStart(2, "0");
    cta.href = project.link;
    cta.textContent = project.action || "Visit live site ↗";
    scroller.scrollTop = 0;
  };

  projects.forEach((project, index) => {
    const button = document.createElement("button");
    button.className = "card";
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML =
      '<div><img loading="lazy" alt=""></div><span></span><small>View project ↗</small>';
    button.querySelector("img").src = project.image;
    button.querySelector("span").textContent = project.name;
    cards.append(button);
    button.onclick = () => {
      renderProject(index);
      onOpenChange(true);
      dialog.showModal();
    };
  });

  dialog.querySelector(".project-prev").onclick = () =>
    renderProject(active - 1);
  dialog.querySelector(".project-next").onclick = () =>
    renderProject(active + 1);
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  dialog.onclose = () => onOpenChange(false);
}
