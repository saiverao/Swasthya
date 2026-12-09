if (getCurrentUser()?.role !== "patient") redirectToLoginWithReturn();
let checkoutFinished = false;
const checkoutForm = document.getElementById("checkoutForm");
const cart = getCart();
const total = cartTotal(cart);
const checkoutTotal = document.getElementById("checkoutTotal");
const orderResult = document.getElementById("orderResult");

checkoutTotal.textContent = `Order total: ${money(total)}`;
if (cart.length === 0) {
  checkoutForm.hidden = true;
  orderResult.innerHTML = `
        <p class="empty-state">Your cart is empty.</p>
        <a class="details-btn" href="medicines.html">Browse medicines</a>
    `;
}

const paymentBox = document.createElement("fieldset");
paymentBox.innerHTML = `<legend>Payment method</legend><label><input type="radio" name="paymentMethod" value="Cash on delivery" checked> Cash on delivery</label>`;
paymentBox.className = "payment-options";
const submitButton = checkoutForm.querySelector('button[type="submit"]');
if (submitButton) submitButton.textContent = "Place Order";
checkoutForm.insertBefore(
  paymentBox,
  checkoutForm.querySelector('button[type="submit"]')?.parentElement ===
    checkoutForm
    ? checkoutForm.querySelector('button[type="submit"]')
    : null,
);
checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (checkoutFinished || submitButton.disabled) return;
  submitButton.disabled = true;
  try {
    await withDataLock(async () => {
      const user = getCurrentUser();
      if (user?.role !== "patient") {
        redirectToLoginWithReturn();
        return;
      }
      if (JSON.stringify(getCart()) !== JSON.stringify(cart)) {
        orderResult.textContent =
          "Your cart changed. Refresh checkout to review the current total.";
        return;
      }
      if (cart.length === 0 || !checkoutForm.reportValidity()) {
        return;
      }

      if (
        document.getElementById("customerName").value.trim().length < 2 ||
        document.getElementById("customerAddress").value.trim().length < 5
      ) {
        orderResult.textContent = "Enter your full name and delivery address.";
        return;
      }
      let approvedPrescription = null;
      if (cart.some(item => item.prescriptionRequired)) {
        const cartSignature = JSON.stringify(
          cart
            .filter(item => item.prescriptionRequired)
            .map(item => [String(item.id), Number(item.quantity)])
            .sort((a, b) => a[0].localeCompare(b[0])),
        );
        const prescriptions = readRecords("swasthya-prescriptions");
        approvedPrescription = prescriptions.find(
          rx => rx.owner === user.id && rx.status === "Approved" && rx.signature === cartSignature,
        );
        if (!approvedPrescription) {
          orderResult.innerHTML = '<p>Prescription upload and approval are required for prescription items in your cart.</p><a class="details-btn" href="prescription.html">Upload prescription</a>';
          return;
        }
      }
      let orders = [];
      try {
        orders = readRecords("swasthya-orders");
      } catch (error) {
        console.warn("Unable to read saved order history.", error);
        orderResult.textContent = "Unable to read order history.";
        return;
      }

      const order = {
        id: `SW-${crypto.randomUUID()}`,
        owner: user.id,
        customer: document.getElementById("customerName").value.trim(),
        phone: document.getElementById("customerPhone").value.trim(),
        address: document.getElementById("customerAddress").value.trim(),
        pincode: document.getElementById("customerPincode").value.trim(),
        items: cart,
        total,
        status: "Pending",
        paymentMethod: "Cash on delivery",
        paymentStatus: "Not collected",
        createdAt: new Date().toISOString(),
        prescriptionId: approvedPrescription ? approvedPrescription.id : null,
        date: new Date().toLocaleString(),
      };

      orders.push(order);
      try {
        localStorage.setItem("swasthya-orders", JSON.stringify(orders));
      } catch (error) {
        orderResult.textContent = "Unable to create order. Please try again.";
        return;
      }
      checkoutFinished = true;
      saveCart([]);
      checkoutForm.hidden = true;

      const confirmation = document.createElement("section");
      confirmation.className = "confirmation-card";
      const heading = document.createElement("h2");
      heading.textContent = "Order Placed Successfully!";
      const details = [
        `Order ID: ${order.id}`,
        `Customer: ${order.customer}`,
        `Total: ₹${order.total}`,
        `Status: ${order.status}`,
        `Payment method: ${order.paymentMethod}`,
        `Payment status: ${order.paymentStatus}`,
      ];
      confirmation.appendChild(heading);
      details.forEach((detail) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = detail;
        confirmation.appendChild(paragraph);
      });
      const homeLink = document.createElement("a");
      homeLink.className = "details-btn";
      homeLink.href = "../../index.html";
      homeLink.textContent = "Return to home";
      confirmation.appendChild(homeLink);
      const track = document.createElement("a");
      track.className = "details-btn";
      track.href = "tracking.html?id=" + encodeURIComponent(order.id);
      track.textContent = "Track Order";
      confirmation.appendChild(track);
      orderResult.replaceChildren(confirmation);
    });
  } catch {
    orderResult.textContent =
      "Unable to save order. Existing records have been preserved.";
  } finally {
    submitButton.disabled = checkoutFinished;
  }
});
