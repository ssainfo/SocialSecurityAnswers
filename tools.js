/* tools.js – specialized Social Security calculators and checklists for ssaanswers.com.
   Everything runs in the browser. Nothing is sent to a server. Checklist progress is
   saved only in this browser's localStorage. All results are estimates. */
(function () {
    "use strict";

    // ---- 2027 figures (SSA 2027 COLA fact sheet, SSA bend points, CMS 2027 fact sheet) ----
    var CREDIT_2027 = 1970;
    var ET_UNDER_FRA = 25560;
    var ET_FRA_YEAR = 67920;
    var TWP_2027 = 1270;
    var FAM = { b1: 1712, b2: 2471, b3: 3223 };

    function $(id) { return document.getElementById(id); }
    function num(id) {
        var el = $(id);
        if (!el) return NaN;
        var v = parseFloat(String(el.value).replace(/[$,\s]/g, ""));
        return isNaN(v) ? NaN : v;
    }
    function money(n) {
        var neg = n < 0;
        n = Math.abs(n);
        var s = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (neg ? "-$" : "$") + s;
    }
    function money0(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
    function out(id, html) { var el = $(id); if (el) el.innerHTML = html; }
    function err(id, msg) { out(id, '<p class="tool-error">' + msg + "</p>"); }

    // Full retirement age for retirement benefits, in months, by year of birth.
    // SSA: born January 1, count the prior year.
    function fraMonths(year) {
        if (year <= 1937) return 65 * 12;
        if (year <= 1942) return 65 * 12 + 2 * (year - 1937);
        if (year <= 1954) return 66 * 12;
        if (year <= 1959) return 66 * 12 + 2 * (year - 1954);
        return 67 * 12;
    }
    function ageText(months) {
        var y = Math.floor(months / 12), m = Math.round(months % 12);
        if (m === 12) { y += 1; m = 0; }
        return y + (m ? " and " + m + (m === 1 ? " month" : " months") : "");
    }

    // Retired worker: percent of PIA. 5/9 of 1% per month for first 36 months early,
    // 5/12 of 1% for each earlier month; delayed credits 2/3 of 1% per month (born 1943+), up to 70.
    function workerFactor(claimMonths, fra) {
        if (claimMonths < fra) {
            var early = fra - claimMonths;
            var red = Math.min(early, 36) * (5 / 9 / 100) + Math.max(0, early - 36) * (5 / 12 / 100);
            return 1 - red;
        }
        var late = Math.min(claimMonths, 70 * 12) - fra;
        return 1 + Math.max(0, late) * (2 / 3 / 100);
    }
    // Spouse / divorced spouse: 25/36 of 1% per month for first 36, 5/12 of 1% after. No delayed credits.
    function spouseFactor(claimMonths, fra) {
        if (claimMonths >= fra) return 1;
        var early = fra - claimMonths;
        var red = Math.min(early, 36) * (25 / 36 / 100) + Math.max(0, early - 36) * (5 / 12 / 100);
        return 1 - red;
    }

    function claimMonthsFrom(prefix) {
        var y = num(prefix + "-age-y"), m = num(prefix + "-age-m");
        if (isNaN(y)) return NaN;
        return y * 12 + (isNaN(m) ? 0 : m);
    }

    // ---------------- Break-even ----------------
    function breakEven() {
        var pia = num("be-pia");
        var by = num("be-birth");
        var a1 = claimMonthsFrom("be-a");
        var a2 = claimMonthsFrom("be-b");
        if (isNaN(pia) || pia <= 0) return err("be-out", "Enter your estimated monthly benefit at full retirement age.");
        if (isNaN(by) || by < 1900 || by > 2010) return err("be-out", "Enter your year of birth.");
        if (isNaN(a1) || isNaN(a2)) return err("be-out", "Enter both claiming ages.");
        if (a1 < 62 * 12 || a2 > 70 * 12 || a1 > 70 * 12 || a2 < 62 * 12) return err("be-out", "Claiming ages must be between 62 and 70.");
        if (a2 <= a1) return err("be-out", "The second claiming age must be later than the first.");
        var fra = fraMonths(by);
        var b1 = pia * workerFactor(a1, fra);
        var b2 = pia * workerFactor(a2, fra);
        // Cumulative from birth-month index: totals equal when b1*(t-a1) = b2*(t-a2)
        var t = (b2 * a2 - b1 * a1) / (b2 - b1);
        var html = '<p><strong>Estimate.</strong> Your full retirement age is ' + ageText(fra) + ".</p>" +
            "<ul>" +
            "<li>Claiming at " + ageText(a1) + ": about <strong>" + money(b1) + "</strong> a month (" + (workerFactor(a1, fra) * 100).toFixed(1) + "% of your full benefit).</li>" +
            "<li>Claiming at " + ageText(a2) + ": about <strong>" + money(b2) + "</strong> a month (" + (workerFactor(a2, fra) * 100).toFixed(1) + "% of your full benefit).</li>" +
            "</ul>";
        if (b2 <= b1) {
            html += "<p>The later benefit is not higher, so there is no break-even age.</p>";
        } else {
            html += "<p>Break-even age: about <strong>" + ageText(Math.ceil(t)) + "</strong>. If you live past this age, waiting until " + ageText(a2) + " pays more in total. If you die before it, claiming at " + ageText(a1) + " pays more in total.</p>";
            var rows = "";
            [70, 75, 78, 80, 82, 85, 90, 95].forEach(function (age) {
                var tm = age * 12;
                var c1 = Math.max(0, tm - a1) * b1, c2 = Math.max(0, tm - a2) * b2;
                rows += "<tr><td>" + age + "</td><td>" + money0(c1) + "</td><td>" + money0(c2) + "</td><td>" + (c2 > c1 ? "Waiting" : c2 < c1 ? "Earlier" : "Same") + "</td></tr>";
            });
            html += '<div class="tool-table-wrap"><table class="tool-table"><thead><tr><th>If you live to</th><th>Total from ' + ageText(a1) + "</th><th>Total from " + ageText(a2) + "</th><th>Higher total</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
        }
        html += '<p class="tool-note">Estimate only. It ignores cost-of-living increases, taxes, and survivor benefits, and assumes the amounts stay the same in today\'s dollars. SSA decides your actual benefit from your earnings record.</p>';
        out("be-out", html);
    }

    // ---------------- Spouse / divorced spouse ----------------
    function spouse() {
        var pia = num("sp-pia");
        var by = num("sp-birth");
        var claim = claimMonthsFrom("sp-c");
        var own = num("sp-own");
        var child = $("sp-child") && $("sp-child").checked;
        var kind = $("sp-kind") ? $("sp-kind").value : "spouse";
        if (isNaN(pia) || pia <= 0) return err("sp-out", "Enter the worker's full benefit amount (their benefit at full retirement age).");
        if (child) {
            var full = pia * 0.5;
            var msg = '<p><strong>Estimate.</strong> A spouse caring for the worker\'s child who is under 16 or disabled can get up to 50% of the worker\'s full benefit, and it is not reduced for age: about <strong>' + money(full) + "</strong> a month.</p>";
            if (kind === "divorced") msg += "<p>Divorced spouses must be at least 62, so the caring-for-a-child rule does not apply to a divorced spouse.</p>";
            return out("sp-out", msg + '<p class="tool-note">Estimate only. Family maximum limits can reduce benefits paid to family members.</p>');
        }
        if (isNaN(by) || by < 1900 || by > 2010) return err("sp-out", "Enter your year of birth.");
        if (isNaN(claim)) return err("sp-out", "Enter the age when you would start.");
        if (claim < 62 * 12) return err("sp-out", "A spouse or divorced spouse can start no earlier than 62, unless caring for a qualifying child.");
        var fra = fraMonths(by);
        var f = spouseFactor(claim, fra);
        var spousal = pia * 0.5 * f;
        var html = '<p><strong>Estimate.</strong> Your full retirement age is ' + ageText(fra) + ". At " + ageText(claim) + ", a " + (kind === "divorced" ? "divorced spouse" : "spouse") + " benefit is about <strong>" + (50 * f).toFixed(1) + "%</strong> of the worker's full benefit.</p>" +
            "<p>Spouse benefit before counting your own benefit: about <strong>" + money(spousal) + "</strong> a month.</p>";
        if (!isNaN(own) && own > 0) {
            var total = Math.max(own, spousal);
            html += "<p>Your own benefit: " + money(own) + " a month. SSA pays your own benefit first" + (spousal > own ? " and adds about " + money(spousal - own) + " as a spouse benefit" : "") + ", so your total would be about <strong>" + money(total) + "</strong> a month.</p>";
        }
        if (claim > fra) html += "<p>Waiting past your full retirement age does not increase a spouse or divorced-spouse benefit.</p>";
        if (kind === "divorced") html += "<p>Divorced-spouse reminder: the marriage must have lasted at least 10 years, and you must be unmarried. If you have been divorced at least 2 continuous years, you may qualify even if your ex-spouse has not applied, as long as your ex-spouse is at least 62.</p>";
        html += '<p class="tool-note">Estimate only. It assumes the worker is receiving benefits or, for a divorced spouse, is eligible. If you were born after January 1, 1954, applying for one benefit means applying for both your own and any spouse benefit. The family maximum can limit benefits for some family members.</p>';
        out("sp-out", html);
    }

    // ---------------- Survivor ----------------
    function survivorFraMonths(year) {
        // SSA survivor full retirement age: 66 for 1945–1956, rising by 2 months a year to 67 for 1962 and later.
        if (year <= 1956) return 66 * 12;
        if (year >= 1962) return 67 * 12;
        return 66 * 12 + 2 * (year - 1956);
    }
    function survivor() {
        var base = num("sv-base");
        var by = num("sv-birth");
        var claim = claimMonthsFrom("sv-c");
        var disabled = $("sv-disabled") && $("sv-disabled").checked;
        if (isNaN(base) || base <= 0) return err("sv-out", "Enter the deceased worker's monthly benefit (or the benefit they would have received).");
        if (isNaN(by) || by < 1900 || by > 2010) return err("sv-out", "Enter your year of birth.");
        var fra = survivorFraMonths(by);
        var pct;
        if (disabled && !isNaN(claim) && claim >= 50 * 12 && claim < 60 * 12) {
            pct = 0.715;
        } else {
            if (isNaN(claim)) return err("sv-out", "Enter the age when survivor benefits would start.");
            if (claim < 60 * 12) return err("sv-out", "Survivor benefits for a widow or widower can start at 60, or at 50 if disabled.");
            if (claim >= fra) pct = 1;
            else {
                var possible = fra - 60 * 12;
                pct = 1 - 0.285 * ((fra - claim) / possible);
            }
        }
        var amt = base * pct;
        var html = '<p><strong>Estimate.</strong> Your full retirement age for survivor benefits is ' + ageText(fra) + ".</p>" +
            "<p>At " + ageText(claim) + ", a surviving spouse would get about <strong>" + (pct * 100).toFixed(1) + "%</strong> of the worker's benefit: about <strong>" + money(amt) + "</strong> a month.</p>";
        if (claim > fra) html += "<p>Waiting past your survivor full retirement age does not increase a survivor benefit.</p>";
        html += '<p class="tool-note">Estimate only. If the deceased worker started retirement benefits early, the survivor benefit can be limited (the widow(er)\'s limit). Survivor benefits are not reduced further for months before 60 for a disabled widow or widower. SSA decides the actual amount.</p>';
        out("sv-out", html);
    }

    // ---------------- Earnings test ----------------
    function earningsTest() {
        var earn = num("et-earn");
        var ben = num("et-benefit");
        var sit = $("et-situation").value;
        if (isNaN(earn) || earn < 0) return err("et-out", "Enter your expected earnings from work for the year.");
        if (isNaN(ben) || ben <= 0) return err("et-out", "Enter your monthly Social Security benefit.");
        var annual = ben * 12;
        var limit, ratio, label;
        if (sit === "under") { limit = ET_UNDER_FRA; ratio = 2; label = "under full retirement age for all of 2027"; }
        else if (sit === "fra") { limit = ET_FRA_YEAR; ratio = 3; label = "reaching full retirement age in 2027 (only earnings before the month you reach it count)"; }
        else {
            return out("et-out", "<p>Starting with the month you reach full retirement age, there is <strong>no earnings limit</strong>. Your benefits are not withheld because of work.</p>");
        }
        var over = Math.max(0, earn - limit);
        var withheld = Math.min(annual, over / ratio);
        var html = "<p><strong>Estimate</strong> for someone " + label + ". The 2027 limit is <strong>" + money0(limit) + "</strong>, and $1 in benefits is withheld for every $" + ratio + " over the limit.</p>";
        if (over === 0) html += "<p>Your earnings are not over the limit, so no benefits would be withheld.</p>";
        else {
            html += "<p>Earnings over the limit: " + money0(over) + ". Benefits withheld for the year: about <strong>" + money0(withheld) + "</strong> of your " + money0(annual) + " in yearly benefits.</p>";
            html += "<p>That leaves about <strong>" + money0(annual - withheld) + "</strong> in benefits for the year, before taxes or Medicare premiums.</p>";
        }
        html += '<p class="tool-note">Estimate only. SSA withholds whole monthly checks rather than part of each check, and counts only wages and net self-employment income. Benefits withheld before full retirement age are not lost: SSA recalculates your benefit at full retirement age to credit months when benefits were withheld.</p>';
        out("et-out", html);
    }

    // ---------------- IRMAA ----------------
    var IRMAA = {
        single: [
            { max: 112000, b: 209.40, d: 0 },
            { max: 141000, b: 293.10, d: 15.40 },
            { max: 177000, b: 418.80, d: 39.70 },
            { max: 212000, b: 544.40, d: 64.00 },
            { max: 499999.99, b: 670.00, d: 88.30 },
            { max: Infinity, b: 711.80, d: 96.40 }
        ],
        joint: [
            { max: 224000, b: 209.40, d: 0 },
            { max: 282000, b: 293.10, d: 15.40 },
            { max: 354000, b: 418.80, d: 39.70 },
            { max: 424000, b: 544.40, d: 64.00 },
            { max: 749999.99, b: 670.00, d: 88.30 },
            { max: Infinity, b: 711.80, d: 96.40 }
        ],
        separate: [
            { max: 112000, b: 209.40, d: 0 },
            { max: 387999.99, b: 670.00, d: 88.30 },
            { max: Infinity, b: 711.80, d: 96.40 }
        ]
    };
    function irmaa() {
        var magi = num("ir-magi");
        var st = $("ir-status").value;
        if (isNaN(magi) || magi < 0) return err("ir-out", "Enter your modified adjusted gross income (MAGI) from your 2025 tax return.");
        var rows = IRMAA[st];
        var idx = 0;
        for (var i = 0; i < rows.length; i++) { if (magi <= rows[i].max) { idx = i; break; } }
        var r = rows[idx];
        var html = "<p><strong>Estimate for 2027.</strong> " + (idx === 0 ? "Your income is within the standard range, so you pay the standard Part B premium." : "Your income is above the standard range, in the " + ["", "first", "second", "third", "fourth", "fifth"][idx] + " IRMAA bracket.") + "</p>" +
            "<ul><li>Part B premium: <strong>" + money(r.b) + "</strong> a month" + (idx ? " (" + money(r.b - 209.40) + " more than the standard $209.40)" : "") + ".</li>" +
            "<li>Part D IRMAA: <strong>" + money(r.d) + "</strong> a month, added to your plan's Part D premium.</li>" +
            "<li>Extra cost per year from IRMAA: about <strong>" + money((r.b - 209.40 + r.d) * 12) + "</strong>.</li></ul>";
        if (st === "separate") html += "<p>This table is for people who are married, lived with their spouse at any time during the year, and filed separate returns.</p>";
        html += '<p class="tool-note">Estimate only. 2027 IRMAA is based on your 2025 tax return. If your income went down because of a life-changing event such as retirement, marriage, divorce, or the death of a spouse, you can ask SSA to use a more recent year with Form SSA-44.</p>';
        out("ir-out", html);
    }

    // ---------------- Back pay ----------------
    function ymIndex(v) {
        if (!v) return NaN;
        var p = v.split("-");
        return parseInt(p[0], 10) * 12 + parseInt(p[1], 10) - 1;
    }
    function ymText(i) {
        var names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        return names[i % 12] + " " + Math.floor(i / 12);
    }
    function backPay() {
        var type = $("bp-type").value;
        var amt = num("bp-amount");
        var app = ymIndex($("bp-apply").value);
        var dec = ymIndex($("bp-decision").value);
        if (isNaN(amt) || amt <= 0) return err("bp-out", "Enter the monthly benefit amount.");
        if (isNaN(app) || isNaN(dec)) return err("bp-out", "Enter the month you applied and the month through which back pay would be paid.");
        if (dec < app && type === "ssi") return err("bp-out", "The end month must be the month you applied or later.");
        var first, notes = [];
        if (type === "ssdi") {
            var onset = ymIndex($("bp-onset").value);
            if (isNaN(onset)) return err("bp-out", "Enter the month SSA found (or you expect SSA to find) your disability began.");
            var als = $("bp-als") && $("bp-als").checked;
            var dayEl = $("bp-onset-day");
            var firstDay = !!(dayEl && dayEl.checked);
            // POMS DI 10105.070: the waiting period begins with the first month the person
            // was disabled for the entire month, i.e. onset on or before the first day of the month.
            // Benefits begin the first full calendar month after the 5-month waiting period.
            var waitStart = firstDay ? onset : onset + 1;
            var afterWait = als ? onset : waitStart + 5;
            var retroLimit = app - 12;
            first = Math.max(afterWait, retroLimit);
            if (als) {
                notes.push("No waiting period applies for ALS approved on or after July 23, 2020, so benefits can start with the onset month, subject to the 12-month limit on payments before the application.");
            } else {
                notes.push("SSDI can be paid for up to 12 months before the month you applied, but generally only after a five-month waiting period. The waiting period starts with the first full calendar month of disability. " +
                    (firstDay ? "Because the disability began on the 1st, " + ymText(onset) + " counts as the first waiting month, and benefits start with " + ymText(afterWait) + "." : "Because the disability began after the 1st, the first waiting month is " + ymText(waitStart) + ", and benefits start with " + ymText(afterWait) + ".") +
                    " The earliest month payable based on your application is " + ymText(retroLimit) + ". The estimate starts with whichever of these is later.");
            }
        } else {
            // 20 CFR 416.501: SSI is not paid for any period before the first month following the month the application is filed.
            first = app + 1;
            notes.push("SSI is not paid for the month you applied. Back payments start with the month after you applied, or the month after you became eligible if that is later. If you became eligible after you applied, your first payable month can be later than " + ymText(first) + ".");
        }
        var months = Math.max(0, dec - first + 1);
        var total = months * amt;
        var html = "<p><strong>Estimate.</strong> Back pay from <strong>" + ymText(first) + "</strong> through <strong>" + ymText(dec) + "</strong>: <strong>" + months + "</strong> month" + (months === 1 ? "" : "s") + " × " + money(amt) + " = about <strong>" + money(total) + "</strong>.</p>";
        if (months === 0) html = "<p><strong>Estimate.</strong> No back-pay months. The first payable month (" + ymText(first) + ") is after the end month.</p>";
        if (type === "ssdi") html += "<p>If a lawyer or representative helped, SSA usually pays their fee directly out of back pay. Past-due SSDI is generally paid in a lump sum.</p>";
        else html += "<p>Past-due SSI is often paid in up to three installments, six months apart, when it is large. SSI back pay can also be reduced if you received certain other payments while waiting.</p>";
        html += "<p>" + notes.join(" ") + "</p>";
        html += '<p class="tool-note">Estimate only. The onset date SSA sets, cost-of-living increases, Medicare premiums, workers\' compensation offsets, and representative fees can all change the amount.</p>';
        out("bp-out", html);
    }

    // ---------------- Work credits ----------------
    var DURATION = [[28, 6], [30, 8], [34, 12], [38, 16], [42, 20], [44, 22], [46, 24], [48, 26], [50, 28], [52, 30], [54, 32], [56, 34], [58, 36], [60, 38], [62, 40]];
    // Official SSA amounts of earnings needed for one credit (quarter of coverage), 1978-2027.
    // Source: https://www.ssa.gov/oact/cola/QC.html
    var QC = {1978:250,1979:260,1980:290,1981:310,1982:340,1983:370,1984:390,1985:410,1986:440,1987:460,1988:470,1989:500,1990:520,1991:540,1992:570,1993:590,1994:620,1995:630,1996:640,1997:670,1998:700,1999:740,2000:780,2001:830,2002:870,2003:890,2004:900,2005:920,2006:970,2007:1000,2008:1050,2009:1090,2010:1120,2011:1120,2012:1130,2013:1160,2014:1200,2015:1220,2016:1260,2017:1300,2018:1320,2019:1360,2020:1410,2021:1470,2022:1510,2023:1640,2024:1730,2025:1810,2026:1890,2027:1970};
    function credits() {
        var lines = $("wc-earnings").value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
        var byYear = {};
        var bad = false;
        lines.forEach(function (line) {
            var m = line.match(/^(\d{4})\s*[,:\s]\s*\$?([\d,\.]+)$/);
            if (!m) { bad = true; return; }
            var y = parseInt(m[1], 10), e = parseFloat(m[2].replace(/,/g, ""));
            byYear[y] = (byYear[y] || 0) + e;
        });
        if (bad) return err("wc-out", "Use one year per line, like: 2024, 32000");
        if (!lines.length) return err("wc-out", "Enter at least one year of earnings.");
        var override = num("wc-per");
        var useOverride = !isNaN(override) && override > 0;
        var total = 0, rows = "", skipped = [];
        Object.keys(byYear).sort().forEach(function (y) {
            y = parseInt(y, 10);
            var per = useOverride ? override : QC[y];
            if (!per) {
                skipped.push(y);
                rows += "<tr><td>" + y + "</td><td>" + money0(byYear[y]) + "</td><td>" + money0(0).replace("$0", "—") + "</td><td>Not counted</td></tr>";
                return;
            }
            var c = Math.min(4, Math.floor(byYear[y] / per));
            total += c;
            rows += "<tr><td>" + y + "</td><td>" + money0(byYear[y]) + "</td><td>" + money0(per) + "</td><td>" + c + "</td></tr>";
        });
        var html = "<p><strong>Estimate.</strong> " + (useOverride ? "Using your amount of " + money0(override) + " per credit for every year, " : "Using SSA's official amount per credit for each year, ") + "the years you entered give about <strong>" + total + "</strong> credits.</p>" +
            '<div class="tool-table-wrap"><table class="tool-table"><thead><tr><th>Year</th><th>Earnings</th><th>Earnings per credit</th><th>Credits (max 4)</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
        if (skipped.length) {
            html += "<p>Not counted: " + skipped.join(", ") + ". " +
                (skipped.some(function (y) { return y < 1978; }) ? "Before 1978, credits were based on calendar quarters, and wages of $50 in a quarter earned one credit, so a yearly total cannot be converted accurately. " : "") +
                (skipped.some(function (y) { return y > 2027; }) ? "SSA has not published the amount per credit for years after 2027. " : "") +
                "Enter an amount in the optional override box only if you want to apply one amount to every year.</p>";
        }
        html += "<p>Retirement: you need 40 credits. " + (total >= 40 ? "The years entered meet that." : "The years entered are " + (40 - total) + " short, if these are all your working years.") + "</p>";
        var age = num("wc-age");
        if (!isNaN(age) && age > 0) {
            var recent;
            if (age < 24) recent = "Before age 24, you may qualify with 6 credits earned in the 3-year period ending when the disability starts.";
            else if (age < 31) {
                var need = Math.floor((age - 21) * 2);
                recent = "From age 24 to 31, you generally need credit for working half the time between age 21 and when the disability began: about " + need + " credits for disability at age " + age + ".";
            } else recent = "At age 31 or older, you generally need at least 20 credits in the 10 years right before the disability began.";
            var dur = null;
            for (var i = 0; i < DURATION.length; i++) { if (age <= DURATION[i][0]) { dur = DURATION[i]; break; } }
            html += "<p><strong>Disability, recent work test:</strong> " + recent + "</p>";
            html += "<p><strong>Disability, duration test:</strong> " + (dur ? "SSA's table says that if disability begins at " + (dur[0] === 28 ? "age 28 or earlier" : "about age " + dur[0]) + ", you generally need about " + dur[1] + " credits (" + (dur[1] / 4) + " years of work)." : "For disability beginning after 62, the requirement approaches 40 credits.") + " This table is an estimate and does not cover all situations.</p>";
        }
        html += '<p class="tool-note">Estimate only. The amount needed for one credit changes each year. It was $1,640 in 2023, $1,730 in 2024, $1,810 in 2025, $1,890 in 2026, and $1,970 in 2027. Your my Social Security account shows your official earnings record.</p>';
        out("wc-out", html);
    }

    // ---------------- Family maximum ----------------
    function familyMax() {
        var pia = num("fm-pia");
        var type = $("fm-type").value;
        if (isNaN(pia) || pia <= 0) return err("fm-out", "Enter the worker's primary insurance amount (PIA).");
        var fm;
        if (type === "disabled") {
            var aime = num("fm-aime");
            if (isNaN(aime) || aime <= 0) return err("fm-out", "Enter the disabled worker's average indexed monthly earnings (AIME).");
            fm = Math.min(Math.max(0.85 * aime, pia), 1.5 * pia);
            fm = Math.floor(fm * 10 + 1e-9) / 10;
        } else {
            fm = 1.5 * Math.min(pia, FAM.b1) +
                2.72 * Math.max(0, Math.min(pia, FAM.b2) - FAM.b1) +
                1.34 * Math.max(0, Math.min(pia, FAM.b3) - FAM.b2) +
                1.75 * Math.max(0, pia - FAM.b3);
            fm = Math.floor(fm * 10 + 1e-9) / 10;
        }
        var forFamily = Math.max(0, fm - pia);
        var html = "<p><strong>Estimate.</strong> The family maximum on this record is about <strong>" + money(fm) + "</strong> a month.</p>";
        if (type === "retirement") {
            html += "<p>The retired worker's own benefit is not reduced by the family maximum. About <strong>" + money(forFamily) + "</strong> a month is left for family members such as a spouse or children, before any reductions for starting early. If their combined benefits are more than that, each family member's benefit is reduced proportionally.</p>";
        } else if (type === "survivor") {
            html += "<p>For survivors, the family maximum limits the total paid to the family on the record. If the survivors' combined benefits are more than the maximum, each is reduced proportionally. A surviving divorced spouse's benefit does not count toward the family maximum.</p>";
        } else {
            html += "<p>For a disabled worker's family, the maximum is 85% of AIME, but not less than the PIA and not more than 150% of the PIA. About <strong>" + money(forFamily) + "</strong> a month is left for family members after the worker's own benefit.</p>";
        }
        html += '<p class="tool-note">Estimate only, using the 2027 family-maximum bend points ($1,712, $2,471, and $3,223) for workers who turn 62 or die in 2027. For workers who became eligible in earlier years, SSA uses that year\'s bend points, adjusted by later cost-of-living increases.</p>';
        out("fm-out", html);
    }

    // ---------------- Checklists (localStorage only) ----------------
    function load(key, fallback) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    }
    function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

    var TWP_KEY = "ssaanswers.twp.v1";
    function monthIndex(v) { return ymIndex(v); }
    function renderTwp() {
        var list = load(TWP_KEY, []);
        var box = $("twp-list");
        if (!box) return;
        list.sort(function (a, b) { return monthIndex(a) - monthIndex(b); });
        if (!list.length) box.innerHTML = '<p class="tool-note">No months added yet.</p>';
        else {
            box.innerHTML = "<ul class=\"check-list\">" + list.map(function (m, i) {
                return "<li>" + ymText(monthIndex(m)) + ' <button type="button" class="check-remove" data-i="' + i + '" aria-label="Remove ' + ymText(monthIndex(m)) + '">Remove</button></li>';
            }).join("") + "</ul>";
            box.querySelectorAll(".check-remove").forEach(function (b) {
                b.addEventListener("click", function () {
                    var l = load(TWP_KEY, []);
                    l.sort(function (a, b) { return monthIndex(a) - monthIndex(b); });
                    l.splice(parseInt(b.getAttribute("data-i"), 10), 1);
                    save(TWP_KEY, l);
                    renderTwp();
                });
            });
        }
        // Rolling 60-month window ending with the latest month entered (or current month).
        var now = new Date();
        var end = now.getFullYear() * 12 + now.getMonth();
        list.forEach(function (m) { end = Math.max(end, monthIndex(m)); });
        var start = end - 59;
        var inWindow = list.filter(function (m) { var i = monthIndex(m); return i >= start && i <= end; });
        var used = inWindow.length;
        var status;
        if (used >= 9) status = "You have counted <strong>" + used + "</strong> trial work months in this 60-month window, so the 9-month trial work period looks complete. After it ends, the 36-month extended period of eligibility begins, and earnings above substantial gainful activity (SGA) can affect payments.";
        else status = "You have counted <strong>" + used + "</strong> of 9 trial work months in the 60-month window from " + ymText(start) + " to " + ymText(end) + ". About <strong>" + (9 - used) + "</strong> more would complete it.";
        out("twp-status", "<p>" + status + "</p>");
    }
    function setupTwp() {
        if (!$("twp-add")) return;
        $("twp-add").addEventListener("click", function () {
            var v = $("twp-month").value;
            if (!v) return;
            var l = load(TWP_KEY, []);
            if (l.indexOf(v) === -1) l.push(v);
            save(TWP_KEY, l);
            $("twp-month").value = "";
            renderTwp();
        });
        $("twp-clear").addEventListener("click", function () { save(TWP_KEY, []); renderTwp(); });
        renderTwp();
    }

    var OP_KEY = "ssaanswers.overpayment.v1";
    var OP_STEPS = [
        ["read", "Read the notice and note the date on it and the amount"],
        ["decide", "Decide whether you disagree with the overpayment (appeal) or agree but it was not your fault and you cannot afford it (waiver)"],
        ["appeal", "If appealing: file the appeal (generally Form SSA-561) within 60 days of receiving the notice"],
        ["waiver", "If requesting a waiver: submit Form SSA-632 (a waiver can be requested at any time)"],
        ["within30", "If you want collection paused: send the appeal or waiver request before 30 days have passed"],
        ["rate", "If you need smaller payments: ask to lower the withholding with Form SSA-634"],
        ["keep", "Keep copies of everything you send and any confirmation"]
    ];
    function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
    function fmtDate(d) { return d.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "long", day: "numeric" }); }
    function parseDate(v) { if (!v) return null; var p = v.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function renderOp() {
        var data = load(OP_KEY, { notice: "", received: "", steps: {} });
        var box = $("op-steps");
        if (!box) return;
        box.innerHTML = OP_STEPS.map(function (s) {
            return '<li><label><input type="checkbox" data-step="' + s[0] + '"' + (data.steps[s[0]] ? " checked" : "") + "> " + s[1] + "</label></li>";
        }).join("");
        box.querySelectorAll("input").forEach(function (c) {
            c.addEventListener("change", function () {
                var d = load(OP_KEY, { notice: "", received: "", steps: {} });
                d.steps[c.getAttribute("data-step")] = c.checked;
                save(OP_KEY, d);
            });
        });
        var notice = parseDate(data.notice), received = parseDate(data.received);
        if (!notice && !received) { out("op-dates", '<p class="tool-note">Enter the date on your notice to see estimated deadlines.</p>'); return; }
        var presumed = received || addDays(notice, 5);
        var sent = notice || addDays(received, -5);
        var appeal = addDays(presumed, 60);
        var collect = addDays(sent, 30);
        var today = new Date(); today.setHours(0, 0, 0, 0);
        function left(d) { var n = Math.round((d - today) / 86400000); return n >= 0 ? n + " day" + (n === 1 ? "" : "s") + " from today" : Math.abs(n) + " day" + (Math.abs(n) === 1 ? "" : "s") + " ago"; }
        var html = "<ul>" +
            "<li>Notice treated as received on <strong>" + fmtDate(presumed) + "</strong>" + (received ? " (the date you entered)." : " (SSA assumes you receive a notice 5 days after the date on it, unless you show it arrived later).") + "</li>" +
            "<li>Appeal deadline, 60 days after receipt: <strong>" + fmtDate(appeal) + "</strong> (" + left(appeal) + ").</li>" +
            "<li>To keep SSA from starting collection while it decides, send an appeal or waiver request before 30 days have passed since the notice" + (notice ? ", about <strong>" + fmtDate(collect) + "</strong> (" + left(collect) + ")" : "") + ".</li>" +
            "<li>A waiver can be requested at any time.</li></ul>" +
            '<p class="tool-note">Estimates only. Weekends and holidays can affect mailing, and your notice controls. If you miss a deadline, you can explain why and ask SSA to extend it.</p>';
        out("op-dates", html);
    }
    function setupOp() {
        if (!$("op-steps")) return;
        var data = load(OP_KEY, { notice: "", received: "", steps: {} });
        $("op-notice").value = data.notice || "";
        $("op-received").value = data.received || "";
        ["op-notice", "op-received"].forEach(function (id) {
            $(id).addEventListener("change", function () {
                var d = load(OP_KEY, { notice: "", received: "", steps: {} });
                d.notice = $("op-notice").value;
                d.received = $("op-received").value;
                save(OP_KEY, d);
                renderOp();
            });
        });
        $("op-clear").addEventListener("click", function () {
            save(OP_KEY, { notice: "", received: "", steps: {} });
            $("op-notice").value = ""; $("op-received").value = "";
            renderOp();
        });
        renderOp();
    }

    function bind(id, fn) { var b = $(id); if (b) b.addEventListener("click", fn); }
    function init() {
        bind("be-go", breakEven);
        bind("sp-go", spouse);
        bind("sv-go", survivor);
        bind("et-go", earningsTest);
        bind("ir-go", irmaa);
        bind("bp-go", backPay);
        bind("wc-go", credits);
        bind("fm-go", familyMax);
        var bpType = $("bp-type");
        if (bpType) {
            var toggle = function () {
                var ssdi = bpType.value === "ssdi";
                $("bp-ssdi-fields").hidden = !ssdi;
            };
            bpType.addEventListener("change", toggle);
            toggle();
        }
        setupTwp();
        setupOp();
        // Open the tool named in the URL hash.
        if (location.hash) {
            var d = document.querySelector(location.hash);
            if (d && d.tagName === "DETAILS") d.open = true;
        }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
