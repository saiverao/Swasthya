// Resolve local assets from this script, so every page uses the same paths.
const catalogueRoot = new URL('../../', document.currentScript.src);
function money(value) {
  return Number.isFinite(value) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value) : 'Price unavailable';
}
function cartTotal(items) {
  return items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;
}
function productMatches(product, search) {
  return [product.name, product.brand, product.category, product.composition, product.sourceCode].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase());
}
function compareProductPrices(a, b, descending = false) {
  if (!Number.isFinite(a.price)) return Number.isFinite(b.price) ? 1 : 0;
  if (!Number.isFinite(b.price)) return -1;
  return descending ? b.price - a.price : a.price - b.price;
}
function productImage(product, className = 'product-photo') {
  product = medicineData.find(item => item.id === Number(product.id)) || product;
  if (!product.image) return '<div class="' + className + ' image-unavailable"><span>Photograph unavailable</span><small>Exact packaging has not been verified</small></div>';
  const illustrated = product.imageKind === 'ai-category-illustration';
  const alt = illustrated ? 'AI illustration of the ' + product.category + ' category; not the actual product packaging' : product.name + ', ' + product.packSize;
  const img = '<img class="' + className + '" src="' + new URL(product.image, catalogueRoot).href + '" alt="' + escapeHTML(alt) + '" loading="lazy" decoding="async" width="320" height="240">';
  return illustrated ? '<figure class="illustrated-product ' + (className === 'cart-product-photo' ? 'illustrated-product-cart' : '') + '">' + img + '<figcaption>AI category illustration</figcaption></figure>' : img;
}
function prescriptionLabel(product) {
  if (product.prescriptionStatus === 'unverified') return 'Prescription status unverified · pharmacist review required';
  return product.prescriptionRequired ? 'Prescription required' : 'Non-medicinal product';
}
function productCard(product) {
  const card = document.createElement('article');
  card.className = 'medicine-card';
  const details = new URL('frontend/pages/medicine_detail.html?id=' + product.id, catalogueRoot).href;
  card.innerHTML = productImage(product) + '<div class="product-info medicine-info">' +
    '<span class="product-category">' + escapeHTML(product.category) + '</span>' +
    '<h3><a href="' + details + '">' + escapeHTML(product.name) + '</a></h3>' +
    '<p class="product-meta">' + escapeHTML(product.brand) + ' · ' + escapeHTML(product.packSize) + '</p>' +
    '<p class="product-price">' + money(product.price) + ' <small class="price-basis">Reference MRP</small></p>' +
    '<div class="product-actions"><a class="details-btn" href="' + details + '">View details</a>' +
    '<button class="add-btn" type="button" ' + (!Number.isFinite(product.price) ? 'disabled' : '') + '>Add to cart</button></div></div>';
  card.querySelector('.add-btn').addEventListener('click', () => addToCart(product.id));
  return card;
}

function getCart() {
  try {
    return normalizeCart(readRecords("swasthya-cart"));
  } catch {
    return [];
  }
}

function saveCart(cart) {
  readRecords("swasthya-cart");
  localStorage.setItem("swasthya-cart", JSON.stringify(normalizeCart(cart)));
  updateCartCount();
}

function updateCartCount() {
  const countElement =
    document.getElementById("cartCount") ||
    document.getElementById("cart-count");
  const count = getCart().reduce((total, item) => total + item.quantity, 0);
  if (countElement) {
    countElement.textContent = count;
  }

  const dashboardCount = document.getElementById("dashboard-cart-count");
  if (dashboardCount) {
    dashboardCount.textContent = count;
  }
}

function addToCart(id) {
  const medicine = medicineData.find((item) => item.id === Number(id));
  if (!medicine) {
    throw new Error(`Medicine ${id} was not found.`);
  }

  if (!Number.isFinite(medicine.price)) { alert('This product cannot be added until its price is verified.'); return; }
  const cart = getCart();
  const existingItem = cart.find((item) => item.id === medicine.id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: medicine.id,
      name: medicine.name,
      price: medicine.price,
      icon: medicine.icon,
      quantity: 1,
      prescriptionRequired: medicine.prescriptionRequired,
    });
  }

  try {
    saveCart(cart);
  } catch {
    alert("Unable to update cart. Existing data has been preserved.");
    return;
  }
  alert(`${medicine.name} added to your cart.`);
}

function openMedicine(id) {
  window.location.href = `medicine_detail.html?id=${encodeURIComponent(id)}`;
}

function renderMedicine() {
  const grid = document.getElementById("medicineGrid");
  if (!grid) {
    return;
  }

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortFilter = document.getElementById("sortFilter");
  if (categoryFilter && categoryFilter.dataset.categoriesReady !== "true") {
    [...new Set(medicineData.map((medicine) => medicine.category))]
      .sort((first, second) => first.localeCompare(second))
      .forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryFilter.appendChild(option);
      });
    categoryFilter.dataset.categoriesReady = "true";
  }
  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const category = categoryFilter ? categoryFilter.value : "All";
  const sort = sortFilter ? sortFilter.value : "default";

  const products = medicineData.filter((medicine) => {
    const matchesSearch = productMatches(medicine, search);
    const matchesCategory =
      category === "All" || medicine.category === category;
    return matchesSearch && matchesCategory;
  });

  if (sort === "low") {
    products.sort((first, second) => compareProductPrices(first, second));
  } else if (sort === "high") {
    products.sort((first, second) => compareProductPrices(first, second, true));
  } else if (sort === "name") {
    products.sort((first, second) => first.name.localeCompare(second.name));
  }

  const resultCount = document.getElementById("resultCount");
  if (resultCount) {
    resultCount.textContent = `${products.length} product${products.length === 1 ? "" : "s"} found`;
  }

  grid.replaceChildren();
  if (products.length === 0) {
    grid.innerHTML = '<p class="empty-state">No matching products found.</p>';
    return;
  }

  let shown = 0;
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'catalogue-more details-btn';
  more.textContent = 'Show more products';
  function showNextProducts() {
    more.remove();
    products.slice(shown, shown + 24).forEach(product => grid.appendChild(productCard(product)));
    shown += 24;
    if (shown < products.length) grid.appendChild(more);
  }
  more.addEventListener('click', showNextProducts);
  showNextProducts();
}

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortFilter = document.getElementById("sortFilter");

  if (searchInput) {
    searchInput.addEventListener("input", renderMedicine);
  }
  if (categoryFilter) {
    categoryFilter.addEventListener("change", renderMedicine);
  }
  if (sortFilter) {
    sortFilter.addEventListener("change", renderMedicine);
  }

  renderMedicine();
  updateCartCount();

  window.addEventListener("storage", (event) => {
    if (event.key === "swasthya-cart") {
      updateCartCount();
    }
  });
});
