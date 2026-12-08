const field = document.getElementById("orderId");
const result = document.getElementById("trackingResult");
field.value = new URLSearchParams(location.search).get("id") || "";
function renderTracking() {
  result.replaceChildren();
  if (!field.value.trim()) return;
  let orders;
  try {
    orders = JSON.parse(localStorage.getItem("swasthya-orders") || "[]");
  } catch {
    orders = [];
  }
  const user = getCurrentUser();
  const order =
    Array.isArray(orders) &&
    orders.find(
      (o) =>
        o &&
        user &&
        (o.owner === user.id || ["admin", "pharmacy"].includes(user.role)) &&
        String(o.id).toLowerCase() === field.value.trim().toLowerCase(),
    );
  if (!order) {
    result.textContent = "Order not found.";
    return;
  }
  const status = displayRecordStatus(order.status);
  const heading = document.createElement("h2");
  heading.textContent = order.id + " — " + status;
  result.append(heading);
  const stages = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"];
  const current = stages.indexOf(status);
  if (current >= 0) {
    const list = document.createElement("ol");
    list.className = "tracking-steps";
    stages.forEach((stage, i) => {
      const li = document.createElement("li");
      li.textContent = stage;
      if (i <= current) li.className = "reached";
      if (i === current) li.setAttribute("aria-current", "step");
      list.append(li);
    });
    result.append(list);
  }
  const paymentStatus = order.paymentStatus;
  const payment = document.createElement("p");
  payment.textContent = "Payment: " + displayPaymentStatus(paymentStatus);
  result.append(payment);
}
document.getElementById("trackForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("id", field.value.trim());
  history.replaceState(null, "", url);
  renderTracking();
});
window.addEventListener("storage", (e) => {
  if (e.key === "swasthya-orders" || e.key === null) renderTracking();
});
window.addEventListener("focus", renderTracking);
renderTracking();
