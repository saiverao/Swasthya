"use strict";
// Fixed action allowlist replaces executable HTML event attributes.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const first = button.dataset.arg0;
  const second = button.dataset.arg1;
  const index = Number(first);
  const validIndex = Number.isSafeInteger(index) && index >= 0;
  const actions = {
    logoutUser: () => logoutUser(),
    openCart: () => openCart(),
    showCategory: () => showCategory(first),
    bookAppointment: () => bookAppointment(first),
    bookDoctor: () => validIndex && ['Online', 'Offline'].includes(second) && bookDoctor(index, second),
    changeQuantity: () => validIndex && [-1, 1].includes(Number(second)) && changeQuantity(index, Number(second)),
    removeItem: () => validIndex && removeItem(index),
    closeCancelModal: () => closeCancelModal(),
    confirmCancelAppointment: () => confirmCancelAppointment(),
    showDashboard: () => showDashboard(),
    showAppointments: () => showAppointments(),
    showOrders: () => showOrders(),
    showProfile: () => showProfile(),
    logoutDashboard: () => logoutDashboard(),
    openCancelModal: () => validIndex && openCancelModal(index),
    updateAppointment: () => validIndex && ['Confirmed', 'Completed'].includes(second) && updateAppointment(index, second),
    updateOrder: () => validIndex && ['Confirmed', 'Packed', 'Shipped', 'Delivered'].includes(second) && updateOrder(index, second),
    reviewPayment: () => validIndex && ['Verified', 'Rejected'].includes(second) && reviewPayment(index, second),
    togglePassword: () => ['loginPassword', 'registerPassword', 'confirmPassword'].includes(first) && togglePassword(first, button),
    continueAsGuest: () => continueAsGuest()
  };
  if (Object.hasOwn(actions, button.dataset.action)) actions[button.dataset.action]();
});
document.addEventListener('submit', event => {
  if (event.target.matches('[data-search-form]')) {
    event.preventDefault();
    searchMedicine();
  }
});
function readRecords(key) {
  const records = JSON.parse(localStorage.getItem(key) || "[]");
  if (
    !Array.isArray(records) ||
    records.some((x) => !x || typeof x !== "object" || Array.isArray(x))
  )
    throw Error("Invalid records");
  return records;
}
async function withDataLock(action) {
  if (!navigator.locks)
    throw Error("This browser does not support safe concurrent updates.");
  return navigator.locks.request("swasthya-data", action);
}
function normalizeCart(records) {
  const items = new Map();
  for (const record of records) {
    const product = medicineData.find((p) => p.id === Number(record.id));
    const quantity = Number(record.quantity);
    if (!product || !Number.isFinite(product.price) || !Number.isSafeInteger(quantity) || quantity < 1) continue;
    items.set(product.id, {
      ...product,
      quantity: Math.min(99, quantity + (items.get(product.id)?.quantity || 0)),
    });
  }
  return [...items.values()];
}
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}
// Convert older saved statuses to current labels without changing saved records.
function displayRecordStatus(value) {
  const aliases = {
    "Booking Confirmed": "Confirmed",
    "Order Placed": "Pending",
    "Order placed": "Pending",
    Done: "Delivered",
  };
  const status = aliases[value] || value;
  return [
    "Pending",
    "Confirmed",
    "Packed",
    "Shipped",
    "Delivered",
    "Completed",
    "Cancelled",
  ].includes(status)
    ? status
    : "Pending";
}
function displayPaymentStatus(value) {
  return [
    "Not collected",
    "Pending verification",
    "Verified",
    "Rejected",
    "Not recorded",
  ].includes(value)
    ? value
    : "Not recorded";
}
function safeDocumentURL(data) {
  return typeof data === "string" &&
    /^data:(image\/(png|jpeg)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(
      data,
    )
    ? data
    : "#";
}
async function validateDocument(file) {
  if (!file.size || file.size > 1048576) throw Error("Invalid size");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = file.name.split(".").pop().toLowerCase();
  if (file.type === "application/pdf") {
    const text = new TextDecoder("latin1").decode(bytes);
    if (
      ext !== "pdf" ||
      !text.startsWith("%PDF-") ||
      !text.trimEnd().endsWith("%%EOF") ||
      !/\bobj\b/.test(text) ||
      /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction|AA)\b/i.test(text)
    )
      throw Error("Invalid PDF");
  } else {
    if (
      !(
        file.type === "image/png" &&
        ext === "png" &&
        bytes[0] === 137 &&
        bytes[1] === 80
      ) &&
      !(
        file.type === "image/jpeg" &&
        ["jpg", "jpeg"].includes(ext) &&
        bytes[0] === 255 &&
        bytes[1] === 216
      )
    )
      throw Error("Invalid image");
    const bitmap = await createImageBitmap(file);
    bitmap.close();
  }
}
document.addEventListener("DOMContentLoaded", () => {
  // Prevent stale protected pages from exposing the previous account after a switch.
  const protectedPage =
    /\/(checkout|appointment|prescription|patient-dashboard|dashboard)\.html$/.test(
      location.pathname,
    );
  const initialUser =
    typeof getCurrentUser === "function" ? getCurrentUser()?.id : null;
  const checkSession = () => {
    if (
      protectedPage &&
      typeof getCurrentUser === "function" &&
      (!getCurrentUser() || getCurrentUser().id !== initialUser)
    ) {
      document.body.hidden = true;
      redirectToLoginWithReturn();
    }
  };
  window.addEventListener("focus", checkSession);
  window.addEventListener("pageshow", checkSession);
  window.addEventListener("storage", checkSession);
  if (protectedPage) setInterval(checkSession, 1000);
  for (const label of document.querySelectorAll("label:not([for])")) {
    const control =
      label.querySelector("input, select, textarea") ||
      label.nextElementSibling?.querySelector("input, select, textarea") ||
      (label.nextElementSibling?.matches("input, select, textarea")
        ? label.nextElementSibling
        : null);
    if (control?.id) label.htmlFor = control.id;
  }
  for (const input of document.querySelectorAll(
    'input[type="text"], input[type="email"], input[type="password"], textarea',
  )) {
    if (!input.hasAttribute("maxlength"))
      input.maxLength =
        input.tagName === "TEXTAREA"
          ? 1000
          : input.type === "password"
            ? 128
            : 254;
  }
  for (const message of document.querySelectorAll(".message"))
    message.setAttribute("role", "status");
});
