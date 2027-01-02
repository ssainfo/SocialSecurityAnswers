/* layout.js – builds the shared site header (site name + compact menu).
   The page's existing menu stays in the HTML; it is only hidden visually
   after the shared header has been built, so nothing is lost without JS. */
(function () {
    var LINKS = [
        ["/", "Home"],
        ["/news.html", "News"],
        ["/replacement.html", "Card Replacement"],
        ["/ssaonline.html", "my Social Security Account"],
        ["/retirement.html", "Retirement"],
        ["/medicare.html", "Medicare"],
        ["/disability.html", "Disability"],
        ["/survivor.html", "Survivor"],
        ["/tax.html", "Tax"],
        ["/ssi.html", "SSI"],
        ["/calculator.html", "Calculator"],
        ["/benefit-tools", "Tools"],
        ["/ssdi-hub", "SSDI Hub"],
        ["/immigrant-ssn-hub", "Immigrant SSN Hub"],
        ["/medicaid.html", "Medicaid"],
        ["/housing.html", "Housing"],
        ["/faq.html", "FAQ"],
        ["/fraud.html", "Fraud"],
        ["/shelter.html", "Shelter"],
        ["/about.html", "About"]
    ];

    function norm(path) {
        path = path.replace(/\.html$/, "").replace(/\/$/, "");
        return path === "" || path === "/index" ? "/" : path;
    }

    function build() {
        if (document.querySelector(".ssa-header")) return;
        var here = norm(location.pathname);
        var header = document.createElement("div");
        header.className = "ssa-header";

        var inner = document.createElement("div");
        inner.className = "ssa-header-inner";

        var brand = document.createElement("a");
        brand.className = "ssa-brand";
        brand.href = "/";
        brand.innerHTML = '<img class="ssa-brand-logo" src="/images/ssa-answers-modern-logo.png" alt="Social Security Answers" width="720" height="170">';

        var toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "ssa-menu-toggle";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", "ssa-site-menu");
        toggle.innerHTML = '<span class="ssa-bars" aria-hidden="true"></span><span>Menu</span>';

        var nav = document.createElement("nav");
        nav.className = "ssa-nav";
        nav.id = "ssa-site-menu";
        nav.setAttribute("aria-label", "Site");
        var ul = document.createElement("ul");
        ul.className = "ssa-nav-list";
        LINKS.forEach(function (pair) {
            var li = document.createElement("li");
            var a = document.createElement("a");
            a.href = pair[0];
            a.textContent = pair[1];
            if (norm(pair[0]) === here) a.setAttribute("aria-current", "page");
            li.appendChild(a);
            ul.appendChild(li);
        });
        // Keep any extra links the page's own menu had (e.g. Blog, language pages).
        var known = {};
        LINKS.forEach(function (pair) { known[pair[0].replace(/\.html$/, "")] = true; known[pair[0]] = true; });
        document.querySelectorAll("body > nav a[href]").forEach(function (a) {
            var href = a.getAttribute("href");
            var key = href.replace(/\.html$/, "");
            if (known[href] || known[key] || a.closest("#google_translate_element")) return;
            known[href] = true;
            var li = document.createElement("li");
            var c = a.cloneNode(true);
            c.removeAttribute("style");
            c.removeAttribute("class");
            li.appendChild(c);
            ul.appendChild(li);
        });
        nav.appendChild(ul);

        // Keep the dark-mode toggle if the old menu had one.
        var dm = document.querySelector("body > nav .dark-mode-btn");

        var row = document.createElement('div');
        row.className = 'ssa-toprow';
        row.appendChild(brand);
        row.appendChild(toggle);
        inner.appendChild(row);
        inner.appendChild(nav);
        header.appendChild(inner);
        document.body.insertBefore(header, document.body.firstChild);

        toggle.addEventListener("click", function () {
            var open = header.classList.toggle("is-open");
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && header.classList.contains("is-open")) {
                header.classList.remove("is-open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.focus();
            }
        });

        // Keep the Google Translate widget if it lived inside an old menu.
        var oldNavs = document.querySelectorAll("body > nav");
        oldNavs.forEach(function (old) {
            var tr = old.querySelector("#google_translate_element");
            if (tr) {
                var holder = document.createElement("div");
                holder.className = "translate-bar";
                holder.style.cssText = "text-align:center;padding:0.6rem 1rem;background:#f0f9ff;border-bottom:1px solid #dbeafe;";
                holder.appendChild(tr);
                header.parentNode.insertBefore(holder, header.nextSibling);
            }
        });

        if (dm) { dm.classList.add("ssa-dark-toggle"); row.appendChild(dm); }

        document.documentElement.classList.add("ssa-modern");

        // Desktop menu: keep one line when it fits; if a page's extra links make it
        // too wide, allow wrapping instead of pushing the page sideways.
        var fitMenu = function () {
            if (window.innerWidth < 1024) { nav.classList.remove("ssa-nav-wrap"); return; }
            nav.classList.remove("ssa-nav-wrap");
            var list = nav.querySelector(".ssa-nav-list");
            if (list && list.scrollWidth > nav.clientWidth + 1) nav.classList.add("ssa-nav-wrap");
        };
        fitMenu();
        window.addEventListener("resize", fitMenu);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMenu);

        // Let wide tables scroll inside their own container instead of widening the page.
        document.querySelectorAll("table").forEach(function (t) {
            if (t.parentElement && t.parentElement.classList.contains("ssa-table-scroll")) return;
            var w = document.createElement("div");
            w.className = "ssa-table-scroll";
            t.parentNode.insertBefore(w, t);
            w.appendChild(t);
        });
    }


    /* ---------- Six design extras: table of contents + fuller footer ---------- */
    var TOC_PAGES = {
        "/disability": 1, "/medicare": 1, "/survivor": 1, "/retirement": 1, "/tax": 1,
        "/ssi": 1, "/replacement": 1, "/faq": 1, "/ssaonline": 1, "/fraud": 1,
        "/medicaid": 1, "/housing": 1, "/shelter": 1,
        "/payment-schedule": 1, "/overpayments": 1, "/spouse-benefits": 1, "/tax-withholding": 1, "/ssa-1099": 1
    };
    var TOC_SKIP = /support us|share this|chat assistant|chatbot|get started|need (more )?help|ready to|start your|take action|need help/i;

    function slug(text) {
        return "section-" + text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    }

    function buildToc() {
        var here = norm(location.pathname);
        if (!TOC_PAGES[here] || document.querySelector(".ssa-toc")) return;
        var heads = Array.prototype.slice.call(document.querySelectorAll("h2, h3"));
        var items = [];
        heads.forEach(function (h) {
            if (h.closest(".ssa-header, footer, .ssa-toc, .ssa-footer-extra")) return;
            if (h.offsetParent === null && getComputedStyle(h).display === "none") return;
            var text = (h.textContent || "").replace(/\s+/g, " ").trim();
            if (!text) return;
            items.push({ h: h, text: text, level: h.tagName });
        });
        // The guide title is the first h2; sections are the headings after it.
        var titleIdx = -1;
        for (var i = 0; i < items.length; i++) { if (items[i].level === "H2") { titleIdx = i; break; } }
        if (titleIdx < 0) return;
        var title = items[titleIdx].h;
        var sections = items.slice(titleIdx + 1).filter(function (it) { return !TOC_SKIP.test(it.text); });
        // Pages built from h2 sections (e.g. my Social Security account) use those h2s.
        if (sections.filter(function (it) { return it.level === "H3"; }).length >= 4) {
            sections = sections.filter(function (it) { return it.level === "H3"; });
        }
        if (sections.length < 4) return;
        if (sections.length > 12) sections = sections.slice(0, 12);

        var nav = document.createElement("nav");
        nav.className = "ssa-toc";
        nav.setAttribute("aria-label", "On this page");
        var label = document.createElement("p");
        label.className = "ssa-toc-title";
        label.textContent = "On this page";
        var ol = document.createElement("ol");
        sections.forEach(function (it) {
            var h = it.h;
            if (!h.id) {
                var base = slug(it.text), id = base, n = 2;
                while (document.getElementById(id)) { id = base + "-" + (n++); }
                h.id = id;
            }
            var li = document.createElement("li");
            var a = document.createElement("a");
            a.href = "#" + h.id;
            a.textContent = it.text.replace(/^[\u2713\u2714\s]+/, "");
            li.appendChild(a);
            ol.appendChild(li);
        });
        nav.appendChild(label);
        nav.appendChild(ol);
        title.parentNode.insertBefore(nav, title.nextSibling);
    }

    function buildFooter() {
        if (document.querySelector(".ssa-footer-extra")) return;
        var box = document.createElement("div");
        box.className = "ssa-footer-extra";
        box.innerHTML =
            '<div class="ssa-footer-grid">' +
              '<div class="ssa-footer-col ssa-footer-brand">' +
                '<img src="/images/ssa-answers-modern-logo.png" alt="Social Security Answers" width="720" height="170" loading="lazy">' +
                '<p>Free, plain-language guides to U.S. Social Security, Medicare, SSI, and SSDI.</p>' +
              '</div>' +
              '<div class="ssa-footer-col"><p class="ssa-footer-head">Popular guides</p><ul>' +
                '<li><a href="/replacement.html">Social Security Card Replacement</a></li>' +
                '<li><a href="/retirement.html">Retirement Benefits</a></li>' +
                '<li><a href="/ssi.html">SSI</a></li>' +
                '<li><a href="/disability.html">Disability (SSDI)</a></li>' +
                '<li><a href="/medicare.html">Medicare</a></li>' +
                '<li><a href="/survivor.html">Survivor Benefits</a></li>' +
                '<li><a href="/calculator.html">Benefits Calculator</a></li>' +
                '<li><a href="/payment-schedule.html">2027 Payment Schedule</a></li>' +
                '<li><a href="/spouse-benefits.html">Spousal &amp; Divorced-Spouse Benefits</a></li>' +
                '<li><a href="/overpayments.html">Overpayments</a></li>' +
                '<li><a href="/faq.html">FAQ</a></li>' +
              '</ul></div>' +
              '<div class="ssa-footer-col"><p class="ssa-footer-head">Languages</p><ul>' +
                '<li><a href="/" lang="en">English</a></li>' +
                '<li><a href="/index-es.html" lang="es">Espa\u00f1ol</a></li>' +
                '<li><a href="/index-zh.html" lang="zh">\u4e2d\u6587</a></li>' +
                '<li><a href="/index-hi.html" lang="hi">\u0939\u093f\u0928\u094d\u0926\u0940</a></li>' +
              '</ul></div>' +
              '<div class="ssa-footer-col"><p class="ssa-footer-head">More</p><ul>' +
                '<li><a href="/news.html">News &amp; 2027 Updates</a></li>' +
                '<li><a href="/ssaonline.html">my Social Security Account</a></li>' +
                '<li><a href="/tax.html">Social Security &amp; Taxes</a></li>' +
                '<li><a href="/tax-calculator.html">Social Security Tax Calculator</a></li>' +
                '<li><a href="/tax-withholding.html">Tax Withholding From Benefits</a></li>' +
                '<li><a href="/ssa-1099.html">Form SSA-1099</a></li>' +
                '<li><a href="/about.html">About</a></li>' +
              '</ul></div>' +
            '</div>' +
            '<p class="ssa-footer-note">Social Security Answers is an independent website and is not affiliated with, endorsed by, or connected to the Social Security Administration (SSA) or any government agency.</p>';
        var footer = document.querySelector("body > footer") || document.querySelector("footer");
        if (footer) {
            footer.classList.add("ssa-has-extra");
            footer.insertBefore(box, footer.firstChild);
        } else {
            var f = document.createElement("footer");
            f.className = "ssa-has-extra";
            f.appendChild(box);
            document.body.appendChild(f);
        }
    }

    function extras() {
        try { buildToc(); } catch (e) {}
        try { buildFooter(); } catch (e) {}
    }

    function loadChat() {
        if (document.querySelector("script[data-ssa-chat]")) return;
        var s = document.createElement("script");
        s.src = "/chatbot.js";
        s.defer = true;
        s.setAttribute("data-ssa-chat", "");
        document.head.appendChild(s);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { build(); extras(); loadChat(); });
    else { build(); extras(); loadChat(); }
})();
