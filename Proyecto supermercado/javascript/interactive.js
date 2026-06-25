const SELECTORS = {
  addButton: ".btn-add",
  productCard: ".product-card",
  productName: ".product-name",
  productPrice: ".product-price",
  productImage: ".product-img",
  cartOpen: "#cart-open",
  cartCount: "#cart-count",
};

const CART_ACTIONS = {
  increase: "increase",
  decrease: "decrease",
  remove: "remove",
};

// Handles the cart data only. It does not touch the DOM.
class CartStore {
  constructor() {
    this.items = [];
  }

  add(product) {
    const cartItem = this.findById(product.id);

    if (cartItem) {
      cartItem.quantity += 1;
      return;
    }

    this.items.push({ ...product, quantity: 1 });
  }

  increase(productId) {
    const item = this.findById(productId);
    if (item) item.quantity += 1;
  }

  decrease(productId) {
    const item = this.findById(productId);
    if (item) item.quantity = Math.max(1, item.quantity - 1);
  }

  remove(productId) {
    this.items = this.items.filter((item) => item.id !== productId);
  }

  findById(productId) {
    return this.items.find((item) => item.id === productId);
  }

  getSnapshot() {
    return {
      items: [...this.items],
      totalItems: this.getTotalItems(),
      totalPrice: this.getTotalPrice(),
    };
  }

  getTotalItems() {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  getTotalPrice() {
    return this.items.reduce((total, item) => {
      return total + item.price * item.quantity;
    }, 0);
  }
}

// Reads product information from the existing product cards.
class ProductReader {
  static fromCard(card) {
    const name = this.getText(card, SELECTORS.productName);
    const priceText = this.getText(card, SELECTORS.productPrice);
    const image = this.getText(card, SELECTORS.productImage);

    return {
      id: this.createId(name),
      name,
      image,
      price: this.parsePrice(priceText),
    };
  }

  static getText(parent, selector) {
    return parent.querySelector(selector).textContent.trim();
  }

  static parsePrice(priceText) {
    return Number(priceText.replace("$", ""));
  }

  static createId(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }
}

// Creates and updates the cart panel UI.
class CartView {
  constructor() {
    this.countElement = document.querySelector(SELECTORS.cartCount);
    this.panel = this.createPanel();
    this.closeButton = this.panel.querySelector(".cart-close");
    this.emptyMessage = this.panel.querySelector(".cart-empty");
    this.list = this.panel.querySelector(".cart-list");
    this.total = this.panel.querySelector(".cart-total strong");
  }

  createPanel() {
    const panel = document.createElement("aside");

    panel.className = "cart-panel";
    panel.innerHTML = this.getPanelTemplate();
    document.body.appendChild(panel);

    return panel;
  }

  getPanelTemplate() {
    return `
      <div class="cart-panel-header">
        <h2>Your cart</h2>
        <button class="cart-close" type="button" aria-label="Close cart">x</button>
      </div>
      <p class="cart-empty">Your cart is empty.</p>
      <div class="cart-list"></div>
      <div class="cart-total">
        <span>Total</span>
        <strong>$0.00</strong>
      </div>
    `;
  }

  open() {
    this.panel.classList.add("is-open");
  }

  close() {
    this.panel.classList.remove("is-open");
  }

  render(cart) {
    this.countElement.textContent = cart.totalItems;
    this.emptyMessage.hidden = cart.items.length > 0;
    this.total.textContent = this.formatMoney(cart.totalPrice);
    this.list.innerHTML = cart.items
      .map((item) => this.getItemTemplate(item))
      .join("");
  }

  getItemTemplate(item) {
    const subtotal = item.price * item.quantity;

    return `
      <article class="cart-item" data-id="${item.id}">
        <span class="cart-item-image">${item.image}</span>
        <div class="cart-item-info">
          <h3>${item.name}</h3>
          <p>${this.formatMoney(item.price)} each</p>
          <div class="cart-item-actions">
            <button type="button" data-action="${CART_ACTIONS.decrease}">-</button>
            <span>${item.quantity}</span>
            <button type="button" data-action="${CART_ACTIONS.increase}">+</button>
            <button type="button" data-action="${CART_ACTIONS.remove}">Remove</button>
          </div>
        </div>
        <strong>${this.formatMoney(subtotal)}</strong>
      </article>
    `;
  }

  formatMoney(value) {
    return `$${value.toFixed(2)}`;
  }
}

// Connects user actions with the store and view.
class CartController {
  constructor(store, view) {
    this.store = store;
    this.view = view;
    this.cartButton = document.querySelector(SELECTORS.cartOpen);
  }

  init() {
    this.bindProductButtons();
    this.bindCartControls();
    this.render();
  }

  bindProductButtons() {
    document.querySelectorAll(SELECTORS.addButton).forEach((button) => {
      button.addEventListener("click", () => this.addProduct(button));
    });
  }

  bindCartControls() {
    this.cartButton.addEventListener("click", (event) => {
      event.preventDefault();
      this.view.open();
    });

    this.view.closeButton.addEventListener("click", () => this.view.close());
    this.view.list.addEventListener("click", (event) =>
      this.handleCartClick(event),
    );
  }

  addProduct(button) {
    const card = button.closest(SELECTORS.productCard);
    const product = ProductReader.fromCard(card);

    this.store.add(product);
    this.render();
    this.view.open();
  }

  handleCartClick(event) {
    const actionButton = event.target.closest("button[data-action]");
    const itemElement = event.target.closest(".cart-item");

    if (!actionButton || !itemElement) return;

    this.runCartAction(actionButton.dataset.action, itemElement.dataset.id);
    this.render();
  }

  runCartAction(action, productId) {
    const actions = {
      [CART_ACTIONS.increase]: () => this.store.increase(productId),
      [CART_ACTIONS.decrease]: () => this.store.decrease(productId),
      [CART_ACTIONS.remove]: () => this.store.remove(productId),
    };

    actions[action]?.();
  }

  render() {
    this.view.render(this.store.getSnapshot());
  }
}

// Starts the cart once the page is ready.
document.addEventListener("DOMContentLoaded", () => {
  const cart = new CartController(new CartStore(), new CartView());
  cart.init();
});
