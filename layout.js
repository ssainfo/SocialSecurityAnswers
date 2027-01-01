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
        brand.innerHTML = '<span class="ssa-brand-mark" aria-hidden="true">SSA</span><span>Social Security Answers</span>';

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

        // Let wide tables scroll inside their own container instead of widening the page.
        document.querySelectorAll("table").forEach(function (t) {
            if (t.parentElement && t.parentElement.classList.contains("ssa-table-scroll")) return;
            var w = document.createElement("div");
            w.className = "ssa-table-scroll";
            t.parentNode.insertBefore(w, t);
            w.appendChild(t);
        });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
    else build();
})();
