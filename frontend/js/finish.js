if (!sessionStorage.getItem("swasthya-intro")) {
  sessionStorage.setItem("swasthya-intro", "1");
  const el = document.createElement("div");
  el.className = "splash";
  el.setAttribute("aria-hidden", "true");
  el.textContent = "＋ Swasthya";
  document.body.append(el);
  setTimeout(() => el.remove(), 850);
}
