/* Muddasir's Electric demo store: cart, filters, search, checkout, admin.
   Demo build by eSYSTUM. Data lives in the browser for this sample. */
(function () {
  "use strict";
  var WA = "923426008700";
  var base = document.body.dataset.base || "";

  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }

  /* Products: built-in catalogue merged with admin edits from this browser */
  function products() {
    var edits = load("me_admin_products", null);
    if (Array.isArray(edits) && edits.length) return edits;
    return (window.ME_PRODUCTS || []).slice();
  }
  function findProduct(slug) {
    return products().filter(function (p) { return p.slug === slug; })[0] || null;
  }
  function money(n) { return "Rs " + Number(n || 0).toLocaleString("en-PK"); }
  function offPct(p) {
    return p.was && p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
  }

  /* Cart */
  function cart() { return load("me_cart", []); }
  function setCart(c) { save("me_cart", c); paintCartCount(); }
  function cartCount() {
    return cart().reduce(function (s, i) { return s + i.qty; }, 0);
  }
  function paintCartCount() {
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      var n = cartCount();
      el.textContent = n;
      el.style.display = n ? "grid" : "none";
    });
  }
  function addToCart(slug, variant, qty) {
    var p = findProduct(slug);
    if (!p) return;
    var c = cart();
    var key = slug + "|" + (variant || "");
    var line = c.filter(function (i) { return i.key === key; })[0];
    if (line) line.qty += qty || 1;
    else c.push({ key: key, slug: slug, variant: variant || "", qty: qty || 1 });
    setCart(c);
    toast(p.name + " added to cart");
  }
  function cartLines() {
    return cart().map(function (i) {
      var p = findProduct(i.slug);
      if (!p) return null;
      return { key: i.key, product: p, variant: i.variant, qty: i.qty, total: p.price * i.qty };
    }).filter(Boolean);
  }
  function subtotal() {
    return cartLines().reduce(function (s, l) { return s + l.total; }, 0);
  }

  var toastTimer = null;
  function toast(msg) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  function productURL(p) {
    var builtIn = (window.ME_PRODUCTS || []).some(function (x) { return x.slug === p.slug; });
    return base + (builtIn ? "product/" + p.slug + ".html"
                           : "product.html?slug=" + encodeURIComponent(p.slug));
  }
  function cardHTML(p) {
    var off = offPct(p);
    return '<article class="card">' +
      '<a class="thumb" href="' + productURL(p) + '">' +
      (off ? '<span class="badge-off">-' + off + '%</span>' : '') +
      '<span class="badge-stock">In stock</span>' +
      '<img src="' + base + p.img + '" alt="' + p.name + '" loading="lazy"></a>' +
      '<div class="body"><span class="cat">' + p.category + '</span>' +
      '<h3><a href="' + productURL(p) + '">' + p.name + '</a></h3>' +
      '<div class="price-row"><span class="price">' + money(p.price) + '</span>' +
      (p.was ? '<span class="was">' + money(p.was) + '</span>' : '') + '</div>' +
      '<button class="btn btn-green add" data-add="' + p.slug + '">Add to Cart</button>' +
      '</div></article>';
  }

  /* Global click handling for add-to-cart buttons */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-add]");
    if (btn) { addToCart(btn.dataset.add, btn.dataset.variant || "", 1); }
  });

  /* Header search */
  document.querySelectorAll("form[data-search]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = f.querySelector("input").value.trim();
      location.href = base + "search.html" + (q ? "?q=" + encodeURIComponent(q) : "");
    });
  });

  /* Listing pages: filter chips + sort + price, rendered from data */
  function initListing() {
    var grid = document.querySelector("[data-listing]");
    if (!grid) return;
    var fixedCat = grid.dataset.listing || "";
    var state = { cat: fixedCat || "All", sort: "featured", max: 0, q: "" };
    var sortSel = document.querySelector("[data-sort]");
    if (new URLSearchParams(location.search).get("deals")) {
      state.sort = "discount";
      if (sortSel) sortSel.value = "discount";
      var title = document.querySelector("[data-listing-title]");
      if (title) title.textContent = "Hot Deals";
      document.title = "Hot Deals | Muddasir's Electric Online Store";
    }
    var priceSel = document.querySelector("[data-price]");
    var countEl = document.querySelector("[data-count]");

    function render() {
      var list = products().filter(function (p) {
        if (state.cat !== "All" && p.category !== state.cat) return false;
        if (state.max && p.price > state.max) return false;
        if (state.q && (p.name + " " + p.category + " " + (p.keywords || "")).toLowerCase()
            .indexOf(state.q) === -1) return false;
        return true;
      });
      if (state.sort === "low") list.sort(function (a, b) { return a.price - b.price; });
      if (state.sort === "high") list.sort(function (a, b) { return b.price - a.price; });
      if (state.sort === "discount") list.sort(function (a, b) { return offPct(b) - offPct(a); });
      if (state.sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
      grid.innerHTML = list.length ? list.map(cardHTML).join("")
        : '<div class="empty" style="grid-column:1/-1"><div class="big">🔍</div>' +
          '<p>No products match. Try another category or clear the filters.</p></div>';
      if (countEl) countEl.textContent = list.length + (list.length === 1 ? " product" : " products");
    }
    document.querySelectorAll("[data-cat-chip]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll("[data-cat-chip]").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        state.cat = chip.dataset.catChip;
        render();
      });
    });
    if (sortSel) sortSel.addEventListener("change", function () { state.sort = sortSel.value; render(); });
    if (priceSel) priceSel.addEventListener("change", function () { state.max = Number(priceSel.value); render(); });
    var searchInput = document.querySelector("[data-live-search]");
    if (searchInput) {
      var params = new URLSearchParams(location.search);
      if (params.get("q")) { searchInput.value = params.get("q"); state.q = params.get("q").toLowerCase(); }
      searchInput.addEventListener("input", function () {
        state.q = searchInput.value.trim().toLowerCase(); render();
      });
    }
    render();
  }

  /* Product page: variant chips, quantity, add, WhatsApp order */
  function initProduct() {
    var root = document.querySelector("[data-product]");
    if (!root) return;
    var slug = root.dataset.product;
    var variant = "";
    var first = root.querySelector("[data-variant]");
    if (first) { variant = first.dataset.variant; first.classList.add("active"); }
    root.querySelectorAll("[data-variant]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        root.querySelectorAll("[data-variant]").forEach(function (c) { c.classList.remove("active"); });
        chip.classList.add("active");
        variant = chip.dataset.variant;
      });
    });
    var qtyInput = root.querySelector("[data-qty]");
    root.querySelectorAll("[data-qty-btn]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = Math.max(1, Math.min(99, Number(qtyInput.value || 1) + Number(b.dataset.qtyBtn)));
        qtyInput.value = v;
      });
    });
    function qty() {
      var v = parseInt(qtyInput.value, 10);
      if (isNaN(v) || v < 1) v = 1;
      if (v > 99) v = 99;
      qtyInput.value = v;
      return v;
    }
    document.querySelectorAll("[data-add-product]").forEach(function (b) {
      b.addEventListener("click", function () { addToCart(slug, variant, qty()); });
    });
    document.querySelectorAll("[data-buy-now]").forEach(function (b) {
      b.addEventListener("click", function () {
        addToCart(slug, variant, qty());
        location.href = base + "checkout.html";
      });
    });
    document.querySelectorAll("[data-wa-product]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = findProduct(slug);
        var msg = "Assalam-o-Alaikum! I want to order:\n" + p.name +
          (variant ? " (" + variant + ")" : "") + " x " + qty() +
          "\nPrice: " + money(p.price) + "\nPlease confirm availability and delivery.";
        window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
      });
    });
    /* Related products */
    var rel = document.querySelector("[data-related]");
    if (rel) {
      var p = findProduct(slug);
      var others = products().filter(function (x) {
        return x.slug !== slug && (!p || x.category === p.category);
      }).slice(0, 4);
      if (others.length < 4) {
        others = others.concat(products().filter(function (x) {
          return x.slug !== slug && others.indexOf(x) === -1;
        }).slice(0, 4 - others.length));
      }
      rel.innerHTML = others.map(cardHTML).join("");
    }
  }

  /* Cart page */
  function deliveryFee(sub, city) {
    if (!sub) return 0;
    var local = /islamabad|rawalpindi/i.test(city || "Islamabad");
    if (local) return sub >= 10000 ? 0 : 300;
    return 500;
  }
  function initCart() {
    var box = document.querySelector("[data-cart-items]");
    if (!box) return;
    function render() {
      var lines = cartLines();
      if (!lines.length) {
        box.innerHTML = '<div class="empty"><div class="big">🛒</div><h3>Your cart is empty</h3>' +
          '<p>Browse the shop and add what you need.</p><br>' +
          '<a class="btn btn-gold" href="' + base + 'shop.html">Shop Now</a></div>';
      } else {
        box.innerHTML = lines.map(function (l) {
          return '<div class="cart-item"><img src="' + base + l.product.img + '" alt="' + l.product.name + '">' +
            '<div style="flex:1"><h3>' + l.product.name + '</h3>' +
            '<div class="meta">' + (l.variant ? l.variant + " · " : "") + money(l.product.price) + ' each</div>' +
            '<div style="display:flex;gap:14px;align-items:center;margin-top:8px">' +
            '<span class="qty"><button data-dec="' + l.key + '">−</button>' +
            '<input value="' + l.qty + '" readonly><button data-inc="' + l.key + '">+</button></span>' +
            '<button class="remove" data-remove="' + l.key + '">Remove</button></div></div>' +
            '<b style="color:var(--green)">' + money(l.total) + '</b></div>';
        }).join("");
      }
      var sub = subtotal(), fee = deliveryFee(sub, "Islamabad");
      var set = function (sel, val) {
        var el = document.querySelector(sel); if (el) el.textContent = val;
      };
      set("[data-subtotal]", money(sub));
      set("[data-delivery]", fee === 0 && sub ? "FREE" : money(fee));
      set("[data-total]", money(sub + fee));
      var note = document.querySelector("[data-free-note]");
      if (note) note.textContent = sub && sub < 10000
        ? "Add " + money(10000 - sub) + " more for free delivery in Islamabad & Rawalpindi."
        : (sub ? "You have free delivery in Islamabad & Rawalpindi." : "");
      var wa = document.querySelector("[data-wa-cart]");
      if (wa) wa.style.display = lines.length ? "" : "none";
    }
    box.addEventListener("click", function (e) {
      var c = cart();
      var inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"),
          rem = e.target.closest("[data-remove]");
      if (inc) c.forEach(function (i) { if (i.key === inc.dataset.inc) i.qty++; });
      if (dec) c.forEach(function (i) { if (i.key === dec.dataset.dec) i.qty = Math.max(1, i.qty - 1); });
      if (rem) c = c.filter(function (i) { return i.key !== rem.dataset.remove; });
      if (inc || dec || rem) { setCart(c); render(); }
    });
    var waBtn = document.querySelector("[data-wa-cart]");
    if (waBtn) waBtn.addEventListener("click", function () {
      var lines = cartLines();
      var msg = "Assalam-o-Alaikum! I want to order:\n" + lines.map(function (l) {
        return "• " + l.product.name + (l.variant ? " (" + l.variant + ")" : "") +
          " x " + l.qty + " = " + money(l.total);
      }).join("\n") + "\nSubtotal: " + money(subtotal()) + "\nPlease confirm delivery charges and time.";
      window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
    });
    render();
  }

  /* Checkout */
  function initCheckout() {
    var form = document.querySelector("[data-checkout]");
    if (!form) return;
    if (!cartLines().length) {
      document.querySelector("[data-checkout-wrap]").innerHTML =
        '<div class="panel empty"><div class="big">🛒</div><h3>Your cart is empty</h3>' +
        '<p>Add something from the shop first, then come back to checkout.</p><br>' +
        '<a class="btn btn-gold" href="' + base + 'shop.html">Shop Now</a></div>';
      return;
    }
    var linesBox = document.querySelector("[data-checkout-lines]");
    function renderSummary() {
      var lines = cartLines();
      var city = (form.querySelector("[name=city]") || {}).value || "Islamabad";
      var sub = subtotal(), fee = deliveryFee(sub, city);
      if (linesBox) {
        linesBox.innerHTML = lines.length ? lines.map(function (l) {
          return '<div class="sum-row"><span>' + l.product.name +
            (l.variant ? " (" + l.variant + ")" : "") + " × " + l.qty +
            '</span><b>' + money(l.total) + '</b></div>';
        }).join("") : '<p style="color:var(--muted)">Your cart is empty.</p>';
      }
      var set = function (sel, val) {
        var el = document.querySelector(sel); if (el) el.textContent = val;
      };
      set("[data-subtotal]", money(sub));
      set("[data-delivery]", fee === 0 && sub ? "FREE" : money(fee));
      set("[data-total]", money(sub + fee));
      return { sub: sub, fee: fee, total: sub + fee };
    }
    form.querySelectorAll("[name=payment]").forEach(function (radio) {
      radio.addEventListener("change", function () {
        document.querySelectorAll(".pay-opt").forEach(function (o) { o.classList.remove("sel"); });
        radio.closest(".pay-opt").classList.add("sel");
        document.querySelectorAll("[data-pay-detail]").forEach(function (d) {
          d.classList.toggle("show", d.dataset.payDetail === radio.value);
        });
      });
    });
    var cityInput = form.querySelector("[name=city]");
    if (cityInput) cityInput.addEventListener("input", renderSummary);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lines = cartLines();
      if (!lines.length) { toast("Your cart is empty"); return; }
      var fd = new FormData(form);
      var phoneDigits = String(fd.get("phone") || "").replace(/[^0-9]/g, "");
      if (!/^03\d{9}$/.test(phoneDigits) && !/^923\d{9}$/.test(phoneDigits)) {
        toast("Please enter a valid mobile number, like 0300 1234567");
        form.querySelector("[name=phone]").focus();
        return;
      }
      var sums = renderSummary();
      var order = {
        id: "ME-" + Math.floor(1000 + Math.random() * 9000),
        date: new Date().toISOString(),
        name: fd.get("name"), phone: fd.get("phone"), address: fd.get("address"),
        city: fd.get("city"), notes: fd.get("notes") || "",
        payment: fd.get("payment"),
        items: lines.map(function (l) {
          return { name: l.product.name, variant: l.variant, qty: l.qty, price: l.product.price };
        }),
        subtotal: sums.sub, delivery: sums.fee, total: sums.total, status: "New"
      };
      var orders = load("me_orders", []);
      orders.unshift(order);
      save("me_orders", orders);
      setCart([]);
      document.querySelector("[data-checkout-wrap]").innerHTML =
        '<div class="panel success"><div class="tick">✓</div>' +
        '<h2 style="color:var(--green)">Order placed. JazakAllah!</h2>' +
        '<p style="margin:10px 0">Order number <b>' + order.id + '</b> · Total <b>' + money(order.total) + '</b></p>' +
        '<p style="color:var(--muted)">' + (order.payment === "cod"
          ? "Please keep the amount ready. Our team will call " + order.phone + " to confirm before dispatch."
          : "Please send your payment screenshot on WhatsApp so we can dispatch your order quickly.") + '</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px">' +
        '<a class="btn btn-wa" target="_blank" href="https://wa.me/' + WA + '?text=' +
        encodeURIComponent("Assalam-o-Alaikum! My order number is " + order.id + " (" + money(order.total) + ").") +
        '">Confirm on WhatsApp</a>' +
        '<a class="btn btn-outline" href="' + base + 'shop.html">Continue Shopping</a></div></div>';
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    renderSummary();
  }

  /* Admin demo */
  function initAdmin() {
    var root = document.querySelector("[data-admin]");
    if (!root) return;
    var loginBox = root.querySelector("[data-admin-login]");
    var dash = root.querySelector("[data-admin-dash]");
    function enter() {
      loginBox.style.display = "none";
      dash.style.display = "";
      renderStats(); renderProducts(); renderOrders();
    }
    var loginForm = root.querySelector("[data-login-form]");
    if (loginForm) loginForm.addEventListener("submit", function (e) { e.preventDefault(); enter(); });

    root.querySelectorAll("[data-admin-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        root.querySelectorAll("[data-admin-tab]").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        root.querySelectorAll("[data-admin-panel]").forEach(function (p) {
          p.style.display = p.dataset.adminPanel === tab.dataset.adminTab ? "" : "none";
        });
      });
    });

    function sampleOrders() {
      return [
        { id: "ME-1042", date: "2026-12-12T10:24:00", name: "Ahmed Raza", phone: "0300 1234567",
          city: "Islamabad", payment: "cod", status: "Shipped", total: 12950,
          items: [{ name: "Ceiling Fan 56 inch BLDC", variant: "White", qty: 1, price: 11500 },
                  { name: "LED Filament Bulb 6W", variant: "Pack of 1", qty: 3, price: 450 }] },
        { id: "ME-1041", date: "2026-12-11T16:02:00", name: "Fatima Noor", phone: "0321 7654321",
          city: "Rawalpindi", payment: "jazzcash", status: "Delivered", total: 8450,
          items: [{ name: "Basin Mixer Tap Chrome", variant: "", qty: 1, price: 6450 },
                  { name: "Health Faucet with Hose", variant: "", qty: 1, price: 1950 }] },
        { id: "ME-1040", date: "2026-12-11T09:41:00", name: "Bilal Chaudhry", phone: "0333 5558899",
          city: "Islamabad", payment: "bank", status: "New", total: 9900,
          items: [{ name: "Cordless Drill Driver 21V", variant: "1 Battery", qty: 1, price: 9900 }] }
      ];
    }
    function allOrders() {
      return load("me_orders", []).concat(sampleOrders());
    }
    function renderStats() {
      var orders = allOrders();
      var revenue = orders.reduce(function (s, o) { return s + o.total; }, 0);
      var set = function (sel, val) {
        var el = root.querySelector(sel); if (el) el.textContent = val;
      };
      set("[data-stat-products]", products().length);
      set("[data-stat-orders]", orders.length);
      set("[data-stat-new]", orders.filter(function (o) { return o.status === "New"; }).length);
      set("[data-stat-revenue]", money(revenue));
    }
    function renderOrders() {
      var tbody = root.querySelector("[data-orders-body]");
      if (!tbody) return;
      tbody.innerHTML = allOrders().map(function (o) {
        var d = new Date(o.date);
        var pill = o.status === "New" ? "new" : (o.status === "Delivered" ? "done" : "ship");
        var pay = { cod: "Cash on Delivery", bank: "Bank Transfer", jazzcash: "JazzCash" }[o.payment] || o.payment;
        return "<tr><td><b>" + o.id + "</b><br><span style='color:var(--muted);font-size:12px'>" +
          d.toLocaleDateString("en-GB") + "</span></td>" +
          "<td>" + o.name + "<br><span style='color:var(--muted);font-size:12px'>" + o.phone + " · " + o.city + "</span></td>" +
          "<td>" + o.items.map(function (i) { return i.name + " × " + i.qty; }).join("<br>") + "</td>" +
          "<td>" + pay + "</td><td><b>" + money(o.total) + "</b></td>" +
          '<td><span class="pill ' + pill + '">' + o.status + "</span></td></tr>";
      }).join("");
    }
    var editingSlug = null;
    function renderProducts() {
      var tbody = root.querySelector("[data-products-body]");
      if (!tbody) return;
      tbody.innerHTML = products().map(function (p) {
        return "<tr><td><img src='" + base + p.img + "' alt=''></td>" +
          "<td><b>" + p.name + "</b><br><span style='color:var(--muted);font-size:12px'>" + p.sku + "</span></td>" +
          "<td>" + p.category + "</td><td>" + money(p.price) + "</td>" +
          "<td style='white-space:nowrap'><button class='chip' data-edit='" + p.slug + "'>Edit</button> " +
          "<button class='chip' data-delete='" + p.slug + "' style='color:var(--red)'>Delete</button></td></tr>";
      }).join("");
      tbody.querySelectorAll("[data-edit]").forEach(function (b) {
        b.addEventListener("click", function () { fillForm(findProduct(b.dataset.edit)); });
      });
      tbody.querySelectorAll("[data-delete]").forEach(function (b) {
        b.addEventListener("click", function () {
          var list = products().filter(function (p) { return p.slug !== b.dataset.delete; });
          save("me_admin_products", list);
          renderProducts(); renderStats();
          toast("Product deleted (demo)");
        });
      });
    }
    var form = root.querySelector("[data-product-form]");
    function fillForm(p) {
      if (!p || !form) return;
      editingSlug = p.slug;
      var addTab = root.querySelector("[data-admin-tab='add']");
      if (addTab) addTab.click();
      form.name.value = p.name;
      form.category.value = p.category;
      form.price.value = p.price;
      form.was.value = p.was || "";
      form.img.value = p.img;
      form.desc.value = p.desc || "";
      form.querySelector("[data-form-title]").textContent = "Edit product";
      form.scrollIntoView({ behavior: "smooth" });
    }
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var list = products();
      var name = form.name.value.trim();
      var slug = editingSlug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      var data = {
        slug: slug, name: name, category: form.category.value,
        price: Number(form.price.value), was: Number(form.was.value) || 0,
        img: form.img.value, desc: form.desc.value.trim(),
        sku: "ME-" + slug.slice(0, 6).toUpperCase(), variants: [], keywords: name.toLowerCase()
      };
      var idx = list.findIndex(function (p) { return p.slug === slug; });
      if (idx >= 0) { data.variants = list[idx].variants || []; list[idx] = data; }
      else list.unshift(data);
      save("me_admin_products", list);
      editingSlug = null;
      form.reset();
      form.querySelector("[data-form-title]").textContent = "Add a new product";
      renderProducts(); renderStats();
      toast(idx >= 0 ? "Product updated (demo)" : "Product added. See it in the shop.");
    });
    var resetBtn = root.querySelector("[data-admin-reset]");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      localStorage.removeItem("me_admin_products");
      renderProducts(); renderStats();
      toast("Catalogue restored to the original sample");
    });
  }

  /* Dynamic product page for products added in the admin demo */
  function initDynamicProduct() {
    var root = document.querySelector("[data-dynamic-product]");
    if (!root) return;
    var slug = new URLSearchParams(location.search).get("slug") || "";
    var p = findProduct(slug);
    if (!p) {
      root.innerHTML = '<div class="panel empty"><div class="big">🔍</div>' +
        '<h3>Product not found</h3><p>It may have been removed from the shop.</p><br>' +
        '<a class="btn btn-gold" href="' + base + 'shop.html">Back to Shop</a></div>';
      return;
    }
    document.title = p.name + " | Muddasir's Electric";
    var off = offPct(p);
    var variants = (p.variants || []).length
      ? '<p class="opt-label">Choose an option</p><div class="chips">' +
        p.variants.map(function (v) {
          return '<button class="chip" data-variant="' + v + '">' + v + "</button>";
        }).join("") + "</div>"
      : "";
    var feats = (p.features || []).length
      ? '<div class="spec"><h3>Key features</h3><ul>' +
        p.features.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul></div>"
      : "";
    root.innerHTML =
      '<p class="crumbs"><a href="' + base + 'index.html">Home</a> / ' +
      '<a href="' + base + 'shop.html">Shop</a> / ' + p.name + "</p>" +
      '<div class="pd" data-product="' + p.slug + '">' +
      '<div class="pd-gallery"><img src="' + base + p.img + '" alt="' + p.name + '"></div>' +
      "<div>" +
      '<span class="cat" style="font-size:11px;font-weight:800;letter-spacing:.1em;' +
      'text-transform:uppercase;color:var(--gold2)">' + p.category + "</span>" +
      "<h1>" + p.name + "</h1>" +
      '<div class="price-row"><span class="price">' + money(p.price) + "</span>" +
      (p.was ? '<span class="was">' + money(p.was) + "</span>" : "") +
      (off ? '<span class="badge-off" style="position:static">Save ' + off + "%</span>" : "") +
      "</div>" +
      (p.was ? '<p class="save-line">You save ' + money(p.was - p.price) +
        " · In stock at F-7 shop</p>" : "") +
      '<p class="desc">' + (p.desc || "") + "</p>" + variants +
      '<p class="opt-label">Quantity</p>' +
      '<span class="qty"><button data-qty-btn="-1" aria-label="Decrease">−</button>' +
      '<input data-qty value="1" inputmode="numeric" aria-label="Quantity">' +
      '<button data-qty-btn="1" aria-label="Increase">+</button></span>' +
      '<div class="pd-actions">' +
      '<button class="btn btn-green" data-add-product>Add to Cart</button>' +
      '<button class="btn btn-gold" data-buy-now>Buy Now</button>' +
      '<button class="btn btn-wa" data-wa-product>Order on WhatsApp</button>' +
      "</div>" + feats + "</div></div>" +
      '<section class="block"><div class="sec-head"><div><h2>You may also need</h2></div></div>' +
      '<div class="grid" data-related></div></section>' +
      '<div class="buy-bar"><div class="buy-bar-price"><b>' + money(p.price) + "</b>" +
      (p.was ? "<span>" + money(p.was) + "</span>" : "") + "</div>" +
      '<button class="btn btn-green" data-add-product>Add to Cart</button>' +
      '<button class="btn btn-wa" data-wa-product>WhatsApp</button></div>';
  }

  document.addEventListener("DOMContentLoaded", function () {
    paintCartCount();
    initListing();
    initDynamicProduct();
    initProduct();
    initCart();
    initCheckout();
    initAdmin();
  });
})();
