const header = document.querySelector("[data-site-header]");
const toggle = document.querySelector(".nav-toggle");
const mobileNav = document.querySelector(".mobile-nav");
const backdrop = document.querySelector("[data-nav-backdrop]");

function setMenu(open) {
  if (!toggle || !mobileNav || !backdrop) return;

  toggle.setAttribute("aria-expanded", String(open));
  toggle.querySelector(".sr-only").textContent = open ? "Menü schließen" : "Menü öffnen";
  mobileNav.hidden = !open;
  mobileNav.classList.toggle("open", open);
  backdrop.classList.toggle("open", open);
  document.body.classList.toggle("no-scroll", open);
}

toggle?.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
backdrop?.addEventListener("click", () => setMenu(false));
mobileNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 900) setMenu(false);
});
window.addEventListener("scroll", () => header?.classList.toggle("scrolled", window.scrollY > 12), { passive: true });

document.querySelectorAll("[data-current-year]").forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});

const copyButton = document.querySelector("[data-copy-email]");
const copyStatus = document.querySelector("[data-copy-status]");
copyButton?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyButton.dataset.copyEmail);
    if (copyStatus) copyStatus.textContent = "E-Mail-Adresse kopiert.";
  } catch {
    if (copyStatus) copyStatus.textContent = `Bitte manuell kopieren: ${copyButton.dataset.copyEmail}`;
  }
});
