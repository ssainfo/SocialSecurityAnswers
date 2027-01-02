/* tax-worksheet.js – estimates the taxable part of Social Security benefits
   using the IRS Social Security Benefits Worksheet method (Publication 915). */
(function () {
    "use strict";
    function n(id) { var v = parseFloat(String(document.getElementById(id).value).replace(/[$,\s]/g, "")); return isNaN(v) ? 0 : Math.max(0, v); }
    function m(x) { return "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function run() {
        var st = document.getElementById("tw-status").value;
        var benefits = n("tw-benefits"), other = n("tw-other"), exempt = n("tw-exempt");
        var out = document.getElementById("tw-out");
        if (benefits <= 0) { out.innerHTML = '<p class="tool-error">Enter your Social Security benefits for the year.</p>'; return; }
        var half = benefits / 2;
        var combined = other + exempt + half;
        var base, adj;
        if (st === "joint") { base = 32000; adj = 44000; }
        else if (st === "separate-together") { base = 0; adj = 0; }
        else { base = 25000; adj = 34000; }
        var taxable;
        if (combined <= base) taxable = 0;
        else if (combined <= adj) taxable = Math.min(half, 0.5 * (combined - base));
        else taxable = Math.min(0.85 * benefits, 0.85 * (combined - adj) + Math.min(half, 0.5 * (adj - base)));
        var tier = combined <= base ? "none of your benefits are taxable" : combined <= adj ? "up to 50% of your benefits can be taxable" : "up to 85% of your benefits can be taxable";
        var rows = [
            ["1. Social Security benefits", m(benefits)],
            ["2. Half of line 1", m(half)],
            ["3. Other income", m(other)],
            ["4. Tax-exempt interest", m(exempt)],
            ["5. Combined income (lines 2 + 3 + 4)", m(combined)],
            ["6. Base amount for your filing status", m(base)],
            ["7. Adjusted base amount", m(adj)],
            ["8. Taxable part of benefits (estimate)", m(taxable)]
        ];
        out.innerHTML = "<p><strong>Estimate:</strong> Your combined income is " + m(combined) + ", so " + tier + ". About <strong>" + m(taxable) + "</strong> of your benefits (" + (taxable / benefits * 100).toFixed(1) + "%) would be included in taxable income.</p>" +
            '<div class="tool-table-wrap"><table class="tool-table"><tbody>' + rows.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>"; }).join("") + "</tbody></table></div>" +
            '<p class="tool-note">The taxable part is added to your other income and taxed at your ordinary rates. It is not taxed at a flat 50% or 85%. Estimate only.</p>';
    }
    function init() { var b = document.getElementById("tw-go"); if (b) b.addEventListener("click", run); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
