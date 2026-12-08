function renderCart() {
  const cartItems = document.getElementById("cartItems");
  const cartSummary = document.getElementById("cartSummary");
  const cart = getCart();

  cartItems.replaceChildren();
  if (cart.length === 0) {
    cartItems.innerHTML = `
            <div class="empty-state">
                <p>Your cart is empty.</p>
                <a class="details-btn" href="medicines.html">Browse medicines</a>
            </div>
        `;
    cartSummary.replaceChildren();
    return;
  }

  cart.forEach((item) => {
    const card = document.createElement("article");
    card.className = "cart-item";
    card.innerHTML = `
            ${productImage(item, "cart-product-photo")}
            <div class="cart-item-info">
                <h2>${escapeHTML(item.name)}</h2>
                <p>${money(item.price)} each</p>
            </div>
            <div class="quantity-control" aria-label="Quantity controls for ${item.name}">
                <button type="button" aria-label="Decrease quantity" data-action="changeQuantity" data-arg0="${item.id}" data-arg1="-1">−</button>
                <strong>${item.quantity}</strong>
                <button type="button" aria-label="Increase quantity" data-action="changeQuantity" data-arg0="${item.id}" data-arg1="1">+</button>
            </div>
            <strong class="cart-subtotal">Subtotal: ${money(item.price * item.quantity)}</strong>
            <button class="remove-btn" type="button" data-action="removeItem" data-arg0="${item.id}">Remove</button>
        `;
    cartItems.appendChild(card);
  });

  const total = cartTotal(cart);
  const requiresPrescription = cart.some((item) => item.prescriptionRequired);
  cartSummary.innerHTML = `
        <h2>Order total: ${money(total)}</h2>
        ${
          requiresPrescription
            ? `
            <p class="prescription-notice">A prescription is required for one or more items.</p>
            <a class="details-btn" href="prescription.html">Prescription information</a>
        `
            : ""
        }
        <a class="add-btn checkout-link" href="checkout.html">Proceed to checkout</a>
    `;
}

function changeQuantity(id, change) {
  const cart = getCart();
  const item = cart.find((product) => product.id === Number(id));
  if (!item) {
    return;
  }

  item.quantity += change;
  try {
    saveCart(cart.filter((product) => product.quantity > 0));
  } catch {
    alert("Unable to update cart.");
    return;
  }
  renderCart();
}

function removeItem(id) {
  try {
    saveCart(getCart().filter((item) => item.id !== Number(id)));
  } catch {
    alert("Unable to update cart.");
    return;
  }
  renderCart();
}

document.addEventListener("DOMContentLoaded", renderCart);

window.addEventListener("storage", (event) => {
  if (event.key === "swasthya-cart") renderCart();
});
