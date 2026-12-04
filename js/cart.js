// ===== cart.js =====

// Use ONE cart key for the whole website
const CART_KEY = "cassanovaCart";

// Load cart from localStorage
function getCart() {
  return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
}

// Save cart to localStorage
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

// Helper: get quantity regardless of item format
function getItemQty(item) {
  return Number(item.qty ?? item.quantity ?? 1);
}

// Helper: set quantity regardless of item format
function setItemQty(item, value) {
  if ("qty" in item || !("quantity" in item)) item.qty = value;
  else item.quantity = value;
}

// Helper: get image regardless of item format
function getItemImg(item) {
  return item.img ?? item.image ?? "";
}

// Helper: get colour regardless of item format
function getItemColour(item) {
  return item.colour ?? item.color ?? "-";
}

// Update cart badge
function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce((sum, item) => sum + getItemQty(item), 0);
  document.querySelectorAll(".cart-badge").forEach(badge => {
    badge.textContent = totalItems;
  });
}

// Add item to cart
function addItemToCart(item) {
  const cart = getCart();
  
  // Try to find if item already exists (same name and color)
  const existingItemIndex = cart.findIndex(i => 
    i.name === item.name && 
    getItemColour(i) === getItemColour(item) &&
    (i.type || "") === (item.type || "")
  );

  if (existingItemIndex > -1) {
    const currentQty = getItemQty(cart[existingItemIndex]);
    setItemQty(cart[existingItemIndex], currentQty + getItemQty(item));
  } else {
    cart.push(item);
  }

  saveCart(cart);
}

// Render cart items in table
function renderCart() {
  const cartItemsContainer = document.getElementById("cart-items");
  if (!cartItemsContainer) return;

  cartItemsContainer.innerHTML = "";

  const cart = getCart();

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `<tr><td colspan="6" class="text-center">Your cart is empty!</td></tr>`;
    document.getElementById("subtotal").textContent = "RM 0.00";
    document.getElementById("total").textContent = "RM 0.00";
    updateShippingLabel(0);
    return;
  }

  cart.forEach((item, index) => {
    const tr = document.createElement("tr");

    const qty = getItemQty(item);
    const img = getItemImg(item);
    const colour = getItemColour(item);

    const detailsLine =
      item.type === "giftcard"
        ? `<small>Gift Card - ${item.method === "email" ? "Email" : "Phone"}: ${item.method === "email" ? (item.email || "-") : (item.phone || "-")}</small>
           ${item.message ? `<br><small>Message: ${escapeHtml(item.message)}</small>` : ""}`
        : (item.subtitle ? `<small>${escapeHtml(item.subtitle)}</small>` : "");

    tr.innerHTML = `
      <td>
        <div class="d-flex align-items-center">
          ${
            img
              ? `<img src="${img}" alt="${escapeHtml(item.name)}" class="cart-item-img">`
              : `<div style="width:80px;height:80px;background:#eee;border-radius:12px;"></div>`
          }
          <div class="ms-3">
            <h6 class="mb-0">${escapeHtml(item.name)}</h6>
            ${detailsLine}
          </div>
        </div>
      </td>

      <td>${escapeHtml(String(colour || "-"))}</td>

      <td class="price">RM ${Number(item.price).toFixed(2)}</td>

      <td>
        ${
          item.type === "giftcard"
            ? "1"
            : `<input type="number" class="form-control quantity-input" value="${qty}" min="1" data-index="${index}">`
        }
      </td>

      <td class="total">RM ${(Number(item.price) * qty).toFixed(2)}</td>

      <td>
        <button class="remove-btn btn btn-sm" data-index="${index}">Remove</button>
      </td>
    `;

    cartItemsContainer.appendChild(tr);
  });

  updateTotals();
  updateCartBadge();
}

// Escape helper (prevents weird HTML in message)
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Update shipping label text (FREE only for Malaysia when subtotal >= 50)
function updateShippingLabel(subtotal) {
  const shippingSelect = document.getElementById("shipping");
  if (!shippingSelect) return;

  const options = shippingSelect.querySelectorAll("option");

  options.forEach(opt => {
    const fee = parseFloat(opt.dataset.fee || "0");
    const zone = opt.dataset.zone || "MY"; // MY or WW

    // Base label
    let label = "";

    if (opt.value === "peninsular") label = "Malaysia Peninsular";
    else if (opt.value === "sabah") label = "Sabah / Sarawak";
    else if (opt.value === "world-standard") label = "Worldwide (Standard)";
    else if (opt.value === "world-express") label = "Worldwide (Express)";
    else label = opt.value;

    // FREE shipping rule ONLY for Malaysia
    if (zone === "MY" && subtotal >= 50) {
      opt.textContent = `${label} - FREE (Orders RM50+)`;
    } else {
      opt.textContent = `${label} - RM${fee}`;
    }
  });
}

// Update subtotal and total (Malaysia FREE shipping when subtotal >= 50; Worldwide no discount)
function updateTotals() {
  const cart = getCart();
  let subtotal = 0;

  cart.forEach(item => {
    const qty = getItemQty(item);
    subtotal += Number(item.price) * qty;
  });

  document.getElementById("subtotal").textContent = "RM " + subtotal.toFixed(2);

  const shippingSelect = document.getElementById("shipping");
  let fee = shippingSelect ? parseFloat(shippingSelect.selectedOptions[0].dataset.fee) : 0;

  const selectedZone = shippingSelect ? (shippingSelect.selectedOptions[0].dataset.zone || "MY") : "MY";

  // ✅ Free shipping ONLY for Malaysia
  if (selectedZone === "MY" && subtotal >= 50) {
    fee = 0;
  }

  document.getElementById("total").textContent = "RM " + (subtotal + fee).toFixed(2);

  updateShippingLabel(subtotal);
}

// Quantity change
document.addEventListener("input", function (e) {
  if (e.target.classList.contains("quantity-input")) {
    const index = Number(e.target.dataset.index);
    let value = parseInt(e.target.value, 10);
    if (isNaN(value) || value < 1) value = 1;

    const cart = getCart();
    if (!cart[index]) return;

    setItemQty(cart[index], value);
    saveCart(cart);
    renderCart();
  }
});

// Remove item
document.addEventListener("click", function (e) {
  if (e.target.classList.contains("remove-btn")) {
    const index = Number(e.target.dataset.index);
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
    renderCart();
  }
});

// Shipping change
document.getElementById("shipping")?.addEventListener("change", updateTotals);

// ===================== CHECKOUT FLOW (PAYMENT + RECEIPT) =====================
let pendingOrder = null;

function formatRM(num) {
  return "RM " + (Number(num) || 0).toFixed(2);
}

function computeSubtotal(cart) {
  return cart.reduce((sum, item) => sum + Number(item.price) * getItemQty(item), 0);
}

function getSelectedShipping() {
  const shippingSelect = document.getElementById("shipping");
  if (!shippingSelect) return { label: "N/A", fee: 0, zone: "MY" };

  const opt = shippingSelect.selectedOptions[0];
  const fee = parseFloat(opt.dataset.fee || "0");
  const zone = opt.dataset.zone || "MY";

  // Use the displayed label text (it updates FREE label nicely)
  const label = opt.textContent;

  return { label, fee, zone };
}

function computeFinalShippingFee(subtotal) {
  const shippingSelect = document.getElementById("shipping");
  if (!shippingSelect) return 0;

  const opt = shippingSelect.selectedOptions[0];
  const baseFee = parseFloat(opt.dataset.fee || "0");
  const zone = opt.dataset.zone || "MY";

  // Free shipping only for Malaysia with subtotal >= 50
  if (zone === "MY" && subtotal >= 50) return 0;

  return baseFee;
}

function getSelectedPaymentMethod() {
  return document.querySelector('input[name="paymentMethod"]:checked')?.value || "Cash on Delivery";
}

function buildReceiptHTML(order) {
  const itemsHtml = order.items.map(it => {
    const qty = getItemQty(it);
    const lineTotal = Number(it.price) * qty;
    const colour = getItemColour(it);
    const size = it.size ? ` / Size: ${escapeHtml(it.size)}` : "";
    return `
      <tr>
        <td style="padding:8px; border-bottom:1px solid #eee;">
          <strong>${escapeHtml(it.name)}</strong><br>
          <small>Colour: ${escapeHtml(String(colour || "-"))}${size}</small>
        </td>
        <td style="padding:8px; border-bottom:1px solid #eee; text-align:center;">${qty}</td>
        <td style="padding:8px; border-bottom:1px solid #eee; text-align:right;">${formatRM(it.price)}</td>
        <td style="padding:8px; border-bottom:1px solid #eee; text-align:right;">${formatRM(lineTotal)}</td>
      </tr>
    `;
  }).join("");

  return `
    <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
      <div>
        <h4 style="margin:0;">CassaNova</h4>
        <div style="opacity:.8;">Receipt</div>
      </div>
      <div style="text-align:right;">
        <div><strong>Order ID:</strong> ${order.orderId}</div>
        <div><strong>Date:</strong> ${order.date}</div>
      </div>
    </div>

    <hr>

    <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
      <div style="min-width:260px;">
        <strong>Customer</strong><br>
        ${escapeHtml(order.customer.name)}<br>
        ${escapeHtml(order.customer.email)}<br>
        ${escapeHtml(order.customer.phone)}<br><br>
        <strong>Address</strong><br>
        ${escapeHtml(order.customer.address)}<br>
        ${escapeHtml(order.customer.city)}
      </div>

      <div style="min-width:260px;">
        <strong>Shipping</strong><br>
        ${escapeHtml(order.shipping.label)}<br>
        <strong>Payment</strong><br>
        ${escapeHtml(order.payment.method)}<br>
        ${order.payment.ref ? `<small>Ref: ${escapeHtml(order.payment.ref)}</small>` : ""}
      </div>
    </div>

    <hr>

    <table style="width:100%; border-collapse:collapse;">
      <thead>
        <tr>
          <th style="text-align:left; padding:8px; border-bottom:2px solid #ddd;">Item</th>
          <th style="text-align:center; padding:8px; border-bottom:2px solid #ddd;">Qty</th>
          <th style="text-align:right; padding:8px; border-bottom:2px solid #ddd;">Price</th>
          <th style="text-align:right; padding:8px; border-bottom:2px solid #ddd;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div style="margin-top:12px; display:flex; justify-content:flex-end;">
      <div style="min-width:280px;">
        <div style="display:flex; justify-content:space-between; padding:6px 0;">
          <span>Subtotal</span><strong>${formatRM(order.subtotal)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; padding:6px 0;">
          <span>Shipping</span><strong>${formatRM(order.shippingFee)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; padding:8px 0; border-top:1px solid #eee;">
          <span>Grand Total</span><strong>${formatRM(order.total)}</strong>
        </div>
      </div>
    </div>

    <p style="margin-top:14px; font-size:.9rem; opacity:.8;">
      Thank you for your purchase! Please keep this receipt for your reference.
    </p>
  `;
}

function openPaymentModal(method) {
  const paymentModalEl = document.getElementById("paymentModal");
  if (!paymentModalEl) return;

  document.getElementById("pm-method").value = method;
  document.getElementById("pm-ref").value = "";
  document.getElementById("pm-receipt").value = "";

  const paymentModal = new bootstrap.Modal(paymentModalEl);
  paymentModal.show();
}

function openReceiptModal(order) {
  const receiptEl = document.getElementById("receiptArea");
  if (receiptEl) receiptEl.innerHTML = buildReceiptHTML(order);

  const receiptModalEl = document.getElementById("receiptModal");
  const receiptModal = new bootstrap.Modal(receiptModalEl);
  receiptModal.show();
}

// Print receipt
document.getElementById("printReceiptBtn")?.addEventListener("click", () => {
  const receiptArea = document.getElementById("receiptArea");
  if (!receiptArea) return;

  const win = window.open("", "_blank");
  win.document.write(`
    <html>
      <head><title>Receipt</title></head>
      <body>${receiptArea.innerHTML}</body>
    </html>
  `);
  win.document.close();
  win.focus();
  win.print();
});

// Confirm payment button
document.getElementById("confirmPaymentBtn")?.addEventListener("click", () => {
  if (!pendingOrder) return;

  const ref = document.getElementById("pm-ref").value.trim();
  if (!ref) {
    alert("Please enter your Reference / Transaction ID.");
    return;
  }

  pendingOrder.payment.ref = ref;

  // Close payment modal
  bootstrap.Modal.getInstance(document.getElementById("paymentModal"))?.hide();

  // Confirm order + show receipt
  finalizeOrder(pendingOrder);
});

function finalizeOrder(order) {
  // Show receipt
  openReceiptModal(order);

  // Clear cart AFTER confirmed
  localStorage.removeItem(CART_KEY);
  renderCart();
  updateCartBadge();

  // Reset form
  document.getElementById("checkout-form")?.reset();

  pendingOrder = null;
}

// Checkout submit (main)
document.getElementById("checkout-form")?.addEventListener("submit", function (e) {
  e.preventDefault();

  // Required checkbox is already enforced by HTML "required"
  const agree = document.getElementById("agreePolicies");
  if (agree && !agree.checked) {
    alert("Please agree to the Policies and Terms & Conditions before checkout.");
    return;
  }

  const cart = getCart();
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  // Collect customer info from the form
  const inputs = this.querySelectorAll("input, textarea");
  const name = inputs[0]?.value.trim() || "";
  const email = inputs[1]?.value.trim() || "";
  const phone = inputs[2]?.value.trim() || "";
  const address = inputs[3]?.value.trim() || "";
  const city = inputs[4]?.value.trim() || "";

  const subtotal = computeSubtotal(cart);
  const shipping = getSelectedShipping();
  const shippingFee = computeFinalShippingFee(subtotal);
  const total = subtotal + shippingFee;

  const method = getSelectedPaymentMethod();

  // Create order object
  const orderId = "CN" + Date.now().toString().slice(-8);
  const date = new Date().toLocaleString();

  pendingOrder = {
    orderId,
    date,
    items: cart,
    customer: { name, email, phone, address, city },
    shipping,
    subtotal,
    shippingFee,
    total,
    payment: { method, ref: "" }
  };

  // If COD: confirm immediately
  if (method === "Cash on Delivery") {
    finalizeOrder(pendingOrder);
    return;
  }

  // Otherwise ask for payment reference
  openPaymentModal(method);
});


// Initialize
renderCart();
updateCartBadge();
document.addEventListener("DOMContentLoaded", () => {
  const paymentNote = document.getElementById("payment-note");
  const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');

  function updatePaymentNote() {
    const selected = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    if (!paymentNote) return;

    if (selected && selected !== "Cash on Delivery") {
      paymentNote.classList.remove("d-none");
    } else {
      paymentNote.classList.add("d-none");
    }
  }

  paymentRadios.forEach(r => r.addEventListener("change", updatePaymentNote));
  updatePaymentNote();
});

