function displayMedicines(items = medicineData) {
  const medicineList = document.getElementById("medicine-list");
  if (!medicineList) {
    return;
  }

  medicineList.replaceChildren();
  if (items.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "No matching products found.";
    medicineList.appendChild(emptyState);
    return;
  }

  items.forEach((medicine) => medicineList.appendChild(productCard(medicine)));
}

function renderDashboard() {
  const categorySelect = document.getElementById("dashboard-category");
  const categoryGrid = document.getElementById("product-categories");
  const categoryNames = [
    ...new Set(medicineData.map((medicine) => medicine.category)),
  ].sort((first, second) => first.localeCompare(second));

  if (categorySelect && categorySelect.dataset.categoriesReady !== "true") {
    categoryNames.forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categorySelect.appendChild(option);
    });
    categorySelect.dataset.categoriesReady = "true";
  }

  if (categoryGrid && categoryGrid.childElementCount === 0) {
    categoryGrid.replaceChildren();
    categoryNames.forEach((category) => {
      const button = document.createElement("button");
      button.className = "category-card product-category-card";
      button.type = "button";
      button.textContent = category;
      button.addEventListener("click", () => {
        if (categorySelect) {
          categorySelect.value = category;
        }
        renderDashboard();
        document
          .getElementById("medicine")
          .scrollIntoView({ behavior: "smooth" });
      });
      categoryGrid.appendChild(button);
    });
  }

  const search = document.getElementById("dashboard-search");
  const selectedCategory = categorySelect ? categorySelect.value : "All";
  const sort = document.getElementById("dashboard-sort");
  const searchTerm = search ? search.value.trim().toLowerCase() : "";
  const selectedSort = sort ? sort.value : "default";
  const products = medicineData.filter((medicine) => {
    const matchesSearch = productMatches(medicine, searchTerm);
    return (
      matchesSearch &&
      (selectedCategory === "All" || medicine.category === selectedCategory)
    );
  });

  if (selectedSort === "low") {
    products.sort((first, second) => compareProductPrices(first, second));
  } else if (selectedSort === "high") {
    products.sort((first, second) => compareProductPrices(first, second, true));
  } else if (selectedSort === "name") {
    products.sort((first, second) => first.name.localeCompare(second.name));
  }

  const resultCount = document.getElementById("dashboard-result-count");
  if (resultCount) {
    resultCount.textContent = `${products.length} product${products.length === 1 ? "" : "s"} found · Showing up to 8. View all medicines for the full catalogue.`;
  }
  displayMedicines(products.slice(0, 8));
}

function renderOrderActivity() {
  const activityList = document.getElementById("order-activity");
  if (!activityList) {
    return;
  }

  let orders = [];
  try {
    const storedOrders = JSON.parse(
      localStorage.getItem("swasthya-orders") || "[]",
    );
    const currentUser = getCurrentUser();
    orders =
      Array.isArray(storedOrders) && currentUser?.role === "patient"
        ? storedOrders.filter((order) => order.owner === currentUser.id)
        : [];
  } catch (error) {
    console.warn("Unable to read saved order history.", error);
  }

  const orderCount = document.getElementById("dashboard-order-count");
  if (orderCount) {
    orderCount.textContent = orders.length;
  }

  activityList.replaceChildren();
  if (orders.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "No orders yet. Your orders will appear here.";
    activityList.appendChild(emptyState);
    return;
  }

  orders
    .slice()
    .reverse()
    .forEach((order) => {
      const entry = document.createElement("article");
      entry.className = "order-entry";
      const summary = document.createElement("div");
      const title = document.createElement("h4");
      title.textContent = `Order ${order.id}`;
      const details = document.createElement("p");
      const itemCount = Array.isArray(order.items)
        ? order.items.reduce(
            (total, item) => total + Number(item?.quantity || 0),
            0,
          )
        : 0;
      details.textContent = `${itemCount} item${itemCount === 1 ? "" : "s"} · ${order.date || "Date unavailable"}`;
      const status = document.createElement("span");
      status.className = "order-status";
      status.textContent = displayRecordStatus(order.status);
      const total = document.createElement("strong");
      total.textContent = `₹${Number(order.total || 0)}`;
      summary.append(title, details);
      entry.append(summary, status, total);
      activityList.appendChild(entry);
    });
}

function searchMedicine() {
  const searchInput = document.getElementById("medicine-search");
  const dashboardSearch = document.getElementById("dashboard-search");
  if (dashboardSearch && searchInput) {
    dashboardSearch.value = searchInput.value;
  }
  renderDashboard();
  document.getElementById("medicine").scrollIntoView({ behavior: "smooth" });
}

function openCart() {
  window.location.href = "frontend/pages/cart.html";
}

function login() {
  window.location.href = "frontend/pages/login.html";
}

function openDoctor() {
  window.location.href = "frontend/pages/doctor.html";
}

function bookAppointment(type) {
  const consultationType = type === "online" ? "Online" : "Offline";
  window.location.href = `frontend/pages/doctor.html?consultation=${encodeURIComponent(consultationType)}`;
}

function showCategory(category) {
  if (category === "Medicines") {
    window.location.href = "frontend/pages/medicines.html";
    return;
  }
  if (category === "Doctor") {
    window.location.href = "frontend/pages/doctor.html";
    return;
  }

  const categorySelect = document.getElementById("dashboard-category");
  if (
    !categorySelect ||
    !Array.from(categorySelect.options).some(
      (option) => option.value === category,
    )
  ) {
    return;
  }
  categorySelect.value = category;
  renderDashboard();
  document.getElementById("medicine").scrollIntoView({ behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", () => {
  const menu = document.getElementById("mobileMenuButton");
  const navigation = document.getElementById("mainNavigation");
  if (menu && navigation) {
    menu.closest("header").classList.add("navigation-ready");
    const closeMenu = () => { menu.setAttribute("aria-expanded", "false"); navigation.classList.remove("is-open"); };
    menu.addEventListener("click", () => {
      const open = menu.getAttribute("aria-expanded") !== "true";
      menu.setAttribute("aria-expanded", String(open)); navigation.classList.toggle("is-open", open);
    });
    navigation.addEventListener("click", event => { if (event.target.closest("a")) closeMenu(); });
    document.addEventListener("keydown", event => { if (event.key === "Escape") { closeMenu(); menu.focus(); } });
    const dashboardLink = document.getElementById("dashboardLink");
    if (dashboardLink && ["admin", "doctor", "pharmacy"].includes(getCurrentUser()?.role)) dashboardLink.href = "frontend/pages/dashboard.html";
  }
  const productCount = document.getElementById("dashboard-product-count");
  if (productCount) {
    productCount.textContent = medicineData.length;
  }
  renderDashboard();
  renderOrderActivity();
  updateCartCount();
  const cartCount = document.getElementById("dashboard-cart-count");
  if (cartCount) {
    cartCount.textContent = getCart().reduce(
      (total, item) => total + item.quantity,
      0,
    );
  }

  const searchInput = document.getElementById("medicine-search");
  if (searchInput) {
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        searchMedicine();
      }
    });
  }

  ["dashboard-search", "dashboard-category", "dashboard-sort"].forEach((id) => {
    const control = document.getElementById(id);
    if (control) {
      control.addEventListener(
        id === "dashboard-search" ? "input" : "change",
        renderDashboard,
      );
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "swasthya-orders") {
      renderOrderActivity();
    }
    if (event.key === "swasthya-cart") {
      const count = getCart().reduce((total, item) => total + item.quantity, 0);
      const dashboardCount = document.getElementById("dashboard-cart-count");
      if (dashboardCount) {
        dashboardCount.textContent = count;
      }
    }
  });
});
