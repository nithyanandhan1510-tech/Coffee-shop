// Edit this list to change the menu
const MENU = [
  { id: 1, name: "Espresso", type: "coffee", price: 2.5, text: "Short and strong, with a chocolate finish" },
  { id: 2, name: "Flat white", type: "coffee", price: 3.8, text: "Double shot with silky steamed milk" },
  { id: 3, name: "Cold brew", type: "coffee", price: 4.2, text: "Steeped for 18 hours, served over ice" },
  { id: 4, name: "Masala chai", type: "tea", price: 3.4, text: "Black tea simmered with ginger and cardamom" },
  { id: 5, name: "Mint green tea", type: "tea", price: 3.0, text: "Green tea with fresh garden mint" },
  { id: 6, name: "Earl Grey", type: "tea", price: 2.9, text: "Black tea scented with bergamot" },
  { id: 7, name: "Butter croissant", type: "bakery", price: 3.2, text: "Folded by hand, baked each morning" },
  { id: 8, name: "Cinnamon bun", type: "bakery", price: 3.9, text: "Soft dough, brown sugar, light glaze" },
  { id: 9, name: "Banana bread", type: "bakery", price: 3.5, text: "Toasted, with salted butter" },
  { id: 10, name: "Cheese scone", type: "bakery", price: 3.3, text: "Mature cheddar and chives" }
];

// Opening and closing hour for each day, Sunday first (null = closed)
const HOURS = [null, [7, 18], [7, 18], [7, 18], [7, 18], [7, 18], [8, 17]];

const CART_KEY = "kettle-cart";
const $ = (id) => document.getElementById(id);
const money = (amount) => "$" + amount.toFixed(2);

/* ---------- Mobile navigation ---------- */
function setNav(open) {
  $("siteNav").classList.toggle("open", open);
  $("navToggle").setAttribute("aria-expanded", open);
}

$("navToggle").addEventListener("click", () => {
  setNav(!$("siteNav").classList.contains("open"));
});

$("siteNav").addEventListener("click", (event) => {
  if (event.target.matches("a")) setNav(false);
});

/* ---------- Open or closed ---------- */
function showOpenStatus() {
  const now = new Date();
  const today = HOURS[now.getDay()];
  const isOpen = today && now.getHours() >= today[0] && now.getHours() < today[1];
  $("openStatus").textContent = isOpen
    ? `Open now, until ${today[1]}:00 today.`
    : "Closed right now. See our opening hours below.";
}

/* ---------- Menu ---------- */
let activeFilter = "all";

function renderMenu() {
  const query = $("search").value.trim().toLowerCase();
  const items = MENU.filter((item) =>
    (activeFilter === "all" || item.type === activeFilter) &&
    (item.name + " " + item.text).toLowerCase().includes(query)
  );

  $("menuList").innerHTML = items.map((item) => `
    <li>
      <div><h3>${item.name}</h3><p>${item.text}</p></div>
      <span class="price">${money(item.price)}</span>
      <button class="add" data-id="${item.id}" aria-label="Add ${item.name} to order">Add</button>
    </li>`).join("");
  $("noResults").hidden = items.length > 0;
}

$("filters").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  activeFilter = button.dataset.filter;
  $("filters").querySelectorAll("button").forEach((b) => {
    b.setAttribute("aria-pressed", b === button);
  });
  renderMenu();
});

$("search").addEventListener("input", renderMenu);

$("menuList").addEventListener("click", (event) => {
  const button = event.target.closest(".add");
  if (!button) return;
  changeQuantity(button.dataset.id, 1);
  button.textContent = "Added";
  setTimeout(() => { button.textContent = "Add"; }, 900);
});

/* ---------- Order cart: { itemId: quantity } ---------- */
let cart = loadCart();

function loadCart() {
  const result = {};
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) || {};
    // Keep only items that are still on the menu
    MENU.forEach(({ id }) => {
      if (Number.isInteger(saved[id]) && saved[id] > 0) result[id] = saved[id];
    });
  } catch {
    // Storage is blocked or damaged: start with an empty cart
  }
  return result;
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // The cart still works until the page is closed
  }
}

function changeQuantity(id, change) {
  cart[id] = (cart[id] || 0) + change;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function renderCart() {
  const items = MENU.filter((item) => cart[item.id]);
  const count = items.reduce((sum, item) => sum + cart[item.id], 0);
  const total = items.reduce((sum, item) => sum + cart[item.id] * item.price, 0);

  $("cartCount").textContent = count;
  $("cartTotal").textContent = money(total);
  $("placeOrder").disabled = count === 0;
  $("cartMessage").textContent = count === 0 ? "Your order is empty. Add something from the menu." : "";
  $("cartItems").innerHTML = items.map((item) => `
    <li>
      <div>${item.name}<br><span class="price">${money(item.price * cart[item.id])}</span></div>
      <div class="quantity">
        <button data-id="${item.id}" data-change="-1" aria-label="Remove one ${item.name}">−</button>
        <span>${cart[item.id]}</span>
        <button data-id="${item.id}" data-change="1" aria-label="Add one ${item.name}">+</button>
      </div>
    </li>`).join("");
}

$("cartItems").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { id, change } = button.dataset;
  changeQuantity(id, Number(change));
  // The list was redrawn, so put keyboard focus back on the same button
  const same = $("cartItems").querySelector(`[data-id="${id}"][data-change="${change}"]`);
  (same || $("closeCart")).focus();
});

$("openCart").addEventListener("click", () => {
  renderCart();
  $("cart").showModal();
});

$("closeCart").addEventListener("click", () => $("cart").close());

// A click on the dark area outside the panel closes it
$("cart").addEventListener("click", (event) => {
  if (event.target === $("cart") && event.clientX < $("cart").getBoundingClientRect().left) {
    $("cart").close();
  }
});

$("placeOrder").addEventListener("click", () => {
  cart = {};
  saveCart();
  renderCart();
  $("cartMessage").textContent = "Thanks! This is a demo, so no real order was sent.";
});

/* ---------- Contact form ---------- */
const checks = {
  name: (value) => value ? "" : "Enter your name.",
  email: (value) => /^\S+@\S+\.\S+$/.test(value) ? "" : "Enter an email like name@example.com.",
  message: (value) => value.length >= 10 ? "" : "Write at least 10 characters."
};

function checkField(id) {
  const error = checks[id]($(id).value.trim());
  $(id + "Error").textContent = error;
  $(id).setAttribute("aria-invalid", Boolean(error));
  return !error;
}

$("contactForm").addEventListener("submit", (event) => {
  event.preventDefault();
  $("formStatus").textContent = "";
  const invalid = Object.keys(checks).filter((id) => !checkField(id));
  if (invalid.length) {
    $(invalid[0]).focus();
    return;
  }
  event.target.reset();
  $("formStatus").textContent = "Thanks! This is a demo, so your message was not sent anywhere.";
});

/* ---------- Start ---------- */
showOpenStatus();
renderMenu();
renderCart();
