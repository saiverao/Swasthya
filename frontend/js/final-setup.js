(() => {
  const base = new URL("../../", document.currentScript.src);
  const routes = {
    home: "index.html",
    doctors: "frontend/pages/doctor.html",
    medicines: "frontend/pages/medicines.html",
    login: "frontend/pages/login.html",
    tracking: "frontend/pages/tracking.html",
    prescriptions: "frontend/pages/prescription.html",
  };
  const route = location.hash.slice(2);
  if (
    location.hash.startsWith("#/") &&
    Object.hasOwn(routes, route) &&
    new URL(routes[route], base).pathname !== location.pathname
  ) {
    location.replace(new URL(routes[route], base));
    return;
  }
  const nav = document.querySelector("nav");
  if (nav && !nav.querySelector("[data-track-link]")) {
    const a = document.createElement("a");
    a.href = new URL(routes.tracking, base);
    a.textContent = "Track Order";
    a.dataset.trackLink = "true";
    nav.append(a);
  }
  // Retire only this project's previously installed network-only worker.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.getRegistration(base.href).then(registration => {
      const worker = registration?.active || registration?.waiting || registration?.installing;
      if (registration?.scope === base.href && worker?.scriptURL === new URL('sw.js', base).href) {
        return registration.unregister();
      }
    }).catch(console.warn);
  }
})();
