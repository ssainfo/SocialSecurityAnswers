/* chatbot.js – sitewide Social Security helper for Social Security Answers.
   Client-side only: answers come from a curated set built from SSA.gov pages and
   the guides on ssaanswers.com. Nothing is sent to a server, and no API key is used.
   Rules and amounts link the SSA.gov page they come from. Reddit links point to
   community discussions on r/SocialSecurity and are not official rules.
   Loaded by layout.js on every page. */
(function () {
    "use strict";
    if (window.__ssaChatLoaded) return;
    window.__ssaChatLoaded = true;

    var SSA_COLA = "https://www.ssa.gov/news/en/cola/factsheets/2027.html";
    var REDDIT = "https://www.reddit.com/r/SocialSecurity/";

    // Each topic: keywords (matched in the question), answer text, guide link,
    // official source link, and an optional r/SocialSecurity discussion link.
    var TOPICS = [
        {
            id: "payment",
            kw: ["payment date", "pay day", "payday", "when is my", "when do i get paid", "when will i get paid", "payment schedule", "get paid", "paid this month", "check arrive", "deposit", "payment", "check come", "money arrive", "when does social security pay", "what day"],
            a: "Social Security retirement, survivors, and disability payments are paid on Wednesdays, based on the birthday of the person whose record pays the benefit: born on the 1st–10th, second Wednesday; 11th–20th, third Wednesday; 21st–31st, fourth Wednesday. People who get both Social Security and SSI, or who started Social Security before May 1997, are paid on the 3rd. SSI is paid on the 1st of the month. If the day falls on a weekend or federal holiday, payment comes the business day before.",
            guide: ["/payment-schedule.html", "2027 payment schedule"],
            src: ["https://www.ssa.gov/pubs/calendar.htm", "SSA: Schedule of Social Security payments"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1px401f/trying_to_figure_out_social_security_payment/", "figuring out the payment schedule"]
        },
        {
            id: "late",
            kw: ["late payment", "payment late", "didn't get", "did not get", "not received", "missing payment", "payment missing", "hasn't arrived", "not arrived", "no deposit", "didn't come", "did not come", "never came", "still waiting for my", "where is my check", "where is my payment"],
            a: "SSA says that if your payment does not arrive on the expected date, you should allow three additional mailing days before contacting Social Security. You can check your payment history in your my Social Security account, or call SSA at 1-800-772-1213 (TTY 1-800-325-0778).",
            guide: ["/payment-schedule.html", "2027 payment schedule"],
            src: ["https://www.ssa.gov/pubs/calendar.htm", "SSA: Schedule of Social Security payments"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1n0n6sj/my_ssi_payment_is_late", "a late SSI payment"]
        },
        {
            id: "replace",
            kw: ["replace", "replacement", "lost card", "lost my card", "stolen card", "new card", "social security card", "ss card", "ssn card", "first ssn", "first-time", "card", "lost my social", "name change", "change my name"],
            a: "To replace a Social Security card, request a replacement from SSA, online if you are eligible or at an SSA office. Eligible U.S. citizens 18 or older with no changes can often replace a card online. Replacement cards are limited to 3 per year and 10 in a lifetime, and a replacement card is usually mailed within 5 to 10 business days after SSA processes the application. The card is free. Non-citizens must show original immigration documents.",
            guide: ["/replacement.html", "replacement card guide"],
            src: ["https://www.ssa.gov/number-card/replace-card", "SSA: Replace your Social Security card"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1m7l2zx/lost_my_card_what_to_do", "lost card, what to do"]
        },
        {
            id: "overpayment",
            kw: ["overpay", "overpaid", "over payment", "paid too much", "owe ssa", "owe social security", "waiver", "pay back", "repay", "owe money", "says i owe", "letter saying i owe", "took my check", "withholding from my check", "notice of overpayment"],
            a: "If SSA says you were paid too much, read the notice right away. You can repay, appeal if you disagree (generally on Form SSA-561), or ask for a waiver if it was not your fault and you cannot afford to repay (Form SSA-632). SSA says it waits at least 30 days after sending the notice before collecting, and if you ask for a waiver or appeal within 30 days, it will not start collecting until it decides your request.",
            guide: ["/overpayments.html", "overpayments guide"],
            src: ["https://www.ssa.gov/manage-benefits/repay-overpaid-benefits", "SSA: Repay overpaid benefits"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1odjk4o/overpayment_notice_received", "overpayment notice received"]
        },
        {
            id: "spouse",
            kw: ["spouse", "spousal", "divorced", "ex-wife", "ex wife", "ex-husband", "ex husband", "husband's record", "wife's record", "married", "wife", "husband", "ex spouse", "my ex", "marriage"],
            a: "A spouse can get up to 50% of a retired or disabled worker's benefit if they start at their own full retirement age, and less if they start earlier (as early as 62). A divorced spouse may qualify on an ex-spouse's record if the marriage lasted at least 10 years, they are at least 62, and they are unmarried. If your spouse or ex-spouse has died, survivor rules apply instead.",
            guide: ["/spouse-benefits.html", "spouse and divorced-spouse benefits"],
            src: ["https://www.ssa.gov/benefits/retirement/planner/applying7.html", "SSA: Benefits for spouses"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1hp1xuj/spouse_benefits/", "spouse benefits discussion"]
        },
        {
            id: "survivor",
            kw: ["survivor", "widow", "widower", "died", "death", "passed away", "deceased", "passed", "died", "death of my", "lost my husband", "lost my wife"],
            a: "Survivor benefits may be paid to a widow, widower, surviving divorced spouse, children, or dependent parents of a worker who died. SSA says you cannot apply for survivor benefits online; call 1-800-772-1213 or visit a local office. The one-time lump-sum death payment is $255.",
            guide: ["/survivor.html", "survivor benefits guide"],
            src: ["https://www.ssa.gov/benefits/survivors/", "SSA: Survivor benefits"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1mfbls9/widow_benefits/", "widow benefits discussion"]
        },
        {
            id: "ssi",
            kw: ["ssi", "supplemental security", "how much is ssi", "ssi amount", "supplemental"],
            a: "In 2027, the federal SSI payment is up to $1,029 a month for an individual and $1,544 a month for a couple, after the 3.6% COLA. SSI is for people with limited income and resources who are 65 or older, blind, or disabled. Resource limits are $2,000 for an individual and $3,000 for a couple. SSI is not taxed.",
            guide: ["/ssi.html", "SSI guide"],
            src: [SSA_COLA, "SSA: 2027 COLA fact sheet"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1d6vsz3/ssdissi_dont_know_how_to_tell_which_one_i_receive", "SSDI or SSI, how to tell"]
        },
        {
            id: "ssdi",
            kw: ["ssdi", "disability", "disabled", "sga", "disabled", "sga"],
            a: "SSDI pays disabled workers who have earned enough work credits. In 2027, the average disabled worker benefit is about $1,701 a month. Substantial gainful activity (SGA) is $1,770 a month for non-blind applicants and $2,950 if blind, and a trial work period month is one with earnings over $1,270.",
            guide: ["/disability.html", "SSDI guide"],
            src: [SSA_COLA, "SSA: 2027 COLA fact sheet"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1qdwgbv/what_should_i_know_about_the_impact_of_returning/", "returning to work on SSDI"]
        },
        {
            id: "cola",
            kw: ["cola", "cost of living", "cost-of-living", "increase", "raise", "going up", "go up"],
            a: "The COLA for 2027 is 3.6%, starting with payments in January 2027. The average retired worker benefit is about $2,170 a month, and the maximum benefit for a worker retiring at full retirement age is $4,188 a month.",
            guide: ["/news.html", "news and 2027 updates"],
            src: [SSA_COLA, "SSA: 2027 COLA fact sheet"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1x5sw8r/2027_social_security_cost_of_living_adjustment/", "2027 COLA announced"]
        },
        {
            id: "retirement",
            kw: ["retire", "retirement", "full retirement age", "fra", "age 62", "at 62", "age 70", "when can i claim", "claim benefits", "delay", "claiming", "claim", "when to take"],
            a: "You can start retirement benefits as early as 62, but they are reduced if you start before full retirement age. Full retirement age is 67 for people born in 1960 or later. Waiting past full retirement age increases your benefit until age 70. In 2027 the earnings test limit is $25,560 a year if you are under full retirement age all year.",
            guide: ["/retirement.html", "retirement benefits guide"],
            src: ["https://www.ssa.gov/benefits/retirement/planner/agereduction.html", "SSA: Starting benefits early"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1i3mc9v/take_social_security_at_62_or_wait_til_fra_67_and", "claim at 62 or wait until 67"]
        },
        {
            id: "medicare",
            kw: ["medicare", "part b", "part a", "part d", "irmaa", "premium", "health insurance at 65"],
            a: "In 2027, the standard Medicare Part B premium is $209.40 a month, the Part A hospital deductible is $1,776, the Part B deductible is $292, and the Part D out-of-pocket cap for covered drugs is $2,400. Higher-income beneficiaries pay more through IRMAA, based on the 2025 tax return.",
            guide: ["/medicare.html", "Medicare 2027 guide"],
            src: ["https://www.medicare.gov/basics/costs/medicare-costs", "Medicare.gov: Medicare costs"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1nlz25m/first_medicare_deduction_from_my_social_security/", "first Medicare deduction"]
        },
        {
            id: "taxed",
            kw: ["taxed", "taxable", "taxes on", "pay tax", "tax on my", "benefits taxed", "tax calculator"],
            a: "Social Security benefits can be taxable if your combined income (half of your benefits plus your other income) is more than $25,000 a year filing individually or $32,000 filing jointly. SSI is not taxed.",
            guide: ["/tax-calculator.html", "Social Security tax calculator"],
            src: ["https://www.irs.gov/taxtopics/tc423", "IRS: Social Security income"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/15mu2rg/is_it_common_practice_for_beneficiaries_to_pay/", "paying taxes on benefits"]
        },
        {
            id: "withholding",
            kw: ["withhold", "withheld", "withholding", "w-4v", "w4v", "take taxes out"],
            a: "You can ask SSA to withhold federal income tax from your monthly Social Security payment at 7%, 10%, 12%, or 22%. You can start, change, or stop it in your my Social Security account, by phone at 1-800-772-1213, or with IRS Form W-4V.",
            guide: ["/tax-withholding.html", "tax withholding guide"],
            src: ["https://www.ssa.gov/manage-benefits/request-withhold-taxes", "SSA: Request to withhold taxes"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1m0m2a4/tax_withholding_on_ss_benefits/", "tax withholding on benefits"]
        },
        {
            id: "1099",
            kw: ["1099", "tax form", "tax statement"],
            a: "Form SSA-1099 is the tax form SSA mails every January to people who received Social Security benefits, showing the benefits paid in the previous year. In January 2027 it covers 2026 benefits. If you did not get it, you can download a replacement from your my Social Security account, or call 1-800-772-1213 and say \"1099\".",
            guide: ["/ssa-1099.html", "SSA-1099 guide"],
            src: ["https://www.ssa.gov/manage-benefits/get-tax-form-10991042s", "SSA: Get your tax form"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1q8k4da/does_ssa_mail_1099s", "does SSA mail 1099s"]
        },
        {
            id: "account",
            kw: ["my social security", "login.gov", "login gov", "id.me", "idme", "id me", "online account", "sign in", "log in", "login", "account"],
            a: "You sign in to my Social Security with a Login.gov or ID.me account. As of June 7, 2025, SSA no longer accepts old Social Security usernames. In your account you can see your benefit verification letter, earnings record, payment history, and tax forms.",
            guide: ["/ssaonline.html", "my Social Security account guide"],
            src: ["https://www.ssa.gov/myaccount/", "SSA: my Social Security"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1jm2f4w/difference_between_idme_and_logingov_sign_up/", "ID.me vs Login.gov sign up"]
        },
        {
            id: "appeal",
            kw: ["appeal", "denied", "denial", "reconsideration", "hearing", "alj", "judge", "turned down", "rejected", "denied my", "reconsider"],
            a: "If SSA denies your claim, you generally have 60 days from receiving the notice to appeal. The levels are reconsideration, a hearing before an administrative law judge (ALJ), Appeals Council review, and federal court. An ALJ hearing is your chance to explain your case to a judge, often with medical and vocational experts.",
            guide: ["/appeal-step1.html", "appeal steps guide"],
            src: ["https://www.ssa.gov/appeals/", "SSA: Appeal a decision"],
            reddit: ["https://www.reddit.com/r/SocialSecurity/comments/1dcr585/how_does_an_alj_hearing_work", "how an ALJ hearing works"]
        },
        {
            id: "fraud",
            kw: ["scam", "fraud", "suspicious", "fake call", "threatened"],
            a: "SSA says it will never threaten you, demand immediate payment, or ask you to pay with gift cards or wire transfers. Do not give personal information to unexpected callers. Report suspected Social Security fraud to the SSA Office of the Inspector General at 1-800-269-0271 or online.",
            guide: ["/fraud.html", "fraud protection guide"],
            src: ["https://oig.ssa.gov/report/", "SSA OIG: Report fraud"]
        },
        {
            id: "contact",
            kw: ["phone number", "call ssa", "contact ssa", "office", "appointment", "talk to someone", "phone", "call", "contact", "reach ssa"],
            a: "You can reach SSA at 1-800-772-1213 (TTY 1-800-325-0778), Monday to Friday, or use the SSA office locator to find your local office and appointment options. This website is independent and cannot access SSA records.",
            src: ["https://www.ssa.gov/agency/contact/", "SSA: Contact SSA"],
            guide: ["/ssaonline.html", "my Social Security account guide"]
        },
        {
            id: "immigrant",
            kw: ["immigrant", "immigration", "noncitizen", "non-citizen", "visa", "h-1b", "h1b", "f-1", "f1 student", "green card", "work permit", "ead", "first ssn", "first social security number", "new ssn", "never had a social security", "international student", "asylum", "refugee"],
            a: "If you are a noncitizen who needs a Social Security number for the first time, SSA says you can start the application online and then go to a local Social Security office with your documents. Some noncitizens can get a number if they are authorized to work, and some for school or another valid nonwork reason. Bring your original immigration documents, such as your passport, I-94, work permit, or Green Card, as they apply to your status. The card is free and usually arrives by mail in 5 to 10 business days after approval.",
            guide: ["/immigrant-ssn-hub.html", "immigrant SSN hub"],
            src: ["https://www.ssa.gov/number-card/request-number-first-time", "SSA: Request a Social Security number for the first time"]
        },
        {
            id: "twp",
            kw: ["trial work", "trial work period", "twp", "working while on disability", "work on ssdi", "back to work", "return to work", "go back to work", "extended period of eligibility"],
            a: "On SSDI, the Trial Work Period lets you test working for at least 9 months and still receive full benefits. The 9 months do not have to be in a row; they count if they fall within a rolling 60-month period. In 2027, a month counts if your gross earnings are over $1,270, or if you are self-employed and work more than 80 hours. After the Trial Work Period, a 36-month extended period of eligibility begins. The Trial Work Period does not apply to SSI. You can track your months with our Trial Work Period tracker.",
            guide: ["/benefit-tools.html#twp-tracker", "Trial Work Period tracker"],
            src: ["https://www.ssa.gov/oact/cola/twp.html", "SSA: Trial Work Period"]
        },
        {
            id: "earningstest",
            kw: ["earnings test", "earnings limit", "work while receiving", "working while collecting", "still working", "keep working", "income limit", "earn too much", "working and collecting", "work after claiming"],
            a: "If you get retirement or survivor benefits and work before full retirement age, the earnings test can temporarily withhold benefits. In 2027, if you are under full retirement age all year, the limit is $25,560 and $1 is withheld for every $2 over it. In the year you reach full retirement age, the limit is $67,920 and $1 is withheld for every $3 over it, counting only earnings before the month you reach full retirement age. Starting with the month you reach full retirement age, there is no earnings limit. Benefits withheld are not lost; SSA recalculates your benefit at full retirement age.",
            guide: ["/benefit-tools.html#earnings-test", "earnings test calculator"],
            src: ["https://www.ssa.gov/benefits/retirement/planner/whileworking.html", "SSA: Receiving benefits while working"]
        },
        {
            id: "breakeven",
            kw: ["break even", "break-even", "breakeven", "claim early or wait", "take it early", "wait until 70", "62 or 70", "when should i claim", "when should i take", "best age to claim", "best time to claim", "62 or wait", "at 62 or wait", "claim early", "wait to claim"],
            a: "The break-even age is when the total benefits from waiting to claim catch up with the total from claiming earlier. Claiming at 62 reduces your benefit, and waiting past full retirement age increases it until 70. For someone born in 1960 or later, claiming at 62 pays 70% of the full benefit, and waiting until 70 pays 124%. Our break-even calculator compares two claiming ages using your own estimate. Health, savings, work, and survivor benefits also matter.",
            guide: ["/benefit-tools.html#break-even", "break-even age calculator"],
            src: ["https://www.ssa.gov/benefits/retirement/planner/delayret.html", "SSA: Delaying retirement"]
        },
        {
            id: "backpay",
            kw: ["back pay", "backpay", "back payment", "back payments", "past due", "retroactive", "lump sum"],
            a: "If you are approved for SSDI, SSA may pay benefits for as many as 12 months before you applied, if you were disabled then and meet the other requirements. Generally there is a five-month waiting period, and the first benefit is paid for the sixth full month after the disability began. SSI back payments generally start from when you applied, and large past-due SSI amounts are often paid in installments. Our back pay estimator gives a rough total from the dates you enter.",
            guide: ["/benefit-tools.html#back-pay", "back pay estimator"],
            src: ["https://www.ssa.gov/faqs/en/questions/KA-01789.html", "SSA: Disability benefits for months before you apply"]
        },
        {
            id: "credits",
            kw: ["work credit", "work credits", "credits", "quarters of coverage", "40 credits", "enough credits", "worked enough"],
            a: "You earn Social Security credits by working and paying Social Security taxes, up to 4 credits a year. In 2027, you earn one credit for every $1,970 in covered earnings, so $7,880 earns all four. You need 40 credits for retirement benefits. For disability, the credits needed depend on your age when the disability began; for example, at 31 or older you generally need 20 credits in the 10 years before it began.",
            guide: ["/benefit-tools.html#work-credits", "work credits calculator"],
            src: ["https://www.ssa.gov/planners/credits.html", "SSA: Social Security credits"]
        },
        {
            id: "familymax",
            kw: ["family maximum", "family max", "maximum family benefit"],
            a: "The family maximum is the most that can be paid in total each month on one worker's record. For retirement and survivor families, it is figured from the worker's benefit with a formula similar to the benefit formula. For a disabled worker's family, it is 85% of the worker's average indexed monthly earnings, but not less than the worker's benefit and not more than 150% of it. If family members' benefits add up to more than the maximum, they are reduced. A divorced spouse's benefit does not count toward it.",
            guide: ["/benefit-tools.html#family-maximum", "family maximum calculator"],
            src: ["https://www.ssa.gov/oact/cola/familymax.html", "SSA: Formula for family maximum benefit"]
        },
        {
            id: "wep",
            kw: ["wep", "gpo", "windfall", "government pension offset", "fairness act", "pension from work not covered", "teacher pension", "non-covered pension"],
            a: "The Windfall Elimination Provision (WEP) and Government Pension Offset (GPO) no longer reduce benefits. The Social Security Fairness Act, signed on January 5, 2025, ended both, and SSA says December 2023 is the last month they apply. Benefits payable for January 2024 and later are not reduced by WEP or GPO. If you think your benefit was affected and was not corrected, contact SSA.",
            guide: ["/wep-gpo.html", "WEP and GPO after the Fairness Act"],
            src: ["https://www.ssa.gov/benefits/retirement/social-security-fairness-act.html", "SSA: Social Security Fairness Act"]
        },
        {
            id: "coordination",
            kw: ["medicare and social security", "sign up for medicare", "enroll in medicare", "delay medicare", "medicare at 65", "still working at 65", "employer coverage", "medicare start"],
            a: "Medicare and Social Security are separate. If you get Social Security, you are usually enrolled in Medicare Part A and Part B automatically when you turn 65. If you are not getting Social Security, you need to sign up, and SSA suggests signing up for Medicare at 65 even if you delay Social Security, because delaying Medicare can cost more later unless you have qualifying coverage through current work. People who get SSDI generally get Medicare after 24 months of disability benefits.",
            guide: ["/medicare-coordination.html", "Medicare and Social Security coordination"],
            src: ["https://www.ssa.gov/benefits/medicare/", "SSA: Medicare"]
        },
        {
            id: "tools",
            kw: ["calculator", "calculators", "estimate my", "checklist", "tracker", "tools"],
            a: "Our calculators page has estimates for break-even age, spouse and divorced-spouse benefits, survivor benefits, the earnings test, 2027 IRMAA, SSDI and SSI back pay, work credits, and the family maximum. It also has a Trial Work Period month tracker and an overpayment appeal deadline checklist, which save progress only in your browser.",
            guide: ["/benefit-tools.html", "calculators and checklists"],
            src: ["https://www.ssa.gov/oact/quickcalc/", "SSA: benefit calculators"]
        }
    ];

    var SUGGEST = [
        "When is my Social Security payment?",
        "How do I replace my Social Security card?",
        "How much is SSI in 2027?",
        "I got an overpayment notice",
        "Can my spouse get benefits?"
    ];

    function norm(s) {
        return (" " + s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'$.%\- ]+/g, " ") + " ").replace(/\s+/g, " ");
    }

    // Words that carry little meaning on their own, ignored when comparing words.
    var STOP = {};
    ("a an the i me my mine we our you your is are was were be been am do does did can could should would will shall to of in on at for from with about and or but if so it its this that these those what when where why how who which have has had get got there their them they he she his her as by not no any some just please tell know want need does social security ssa benefit benefits").split(" ").forEach(function (w) { STOP[w] = true; });

    // Everyday wording mapped to the words used in the topic keywords.
    var SYN = {
        hubby: "husband", wifey: "wife", spouse: "spouse", ex: "ex spouse",
        passed: "died", passing: "died", dies: "died", death: "died", deceased: "died", gone: "died",
        cheque: "check", paycheck: "check", deposited: "deposit", deposits: "deposit",
        denied: "denied", denial: "denied", reject: "denied", rejected: "denied", refused: "denied", turned: "denied",
        owe: "owe", owed: "owe", owing: "owe", overpaid: "overpayment", overpayment: "overpayment",
        taxes: "tax", taxed: "taxed", taxable: "taxable",
        retire: "retirement", retiring: "retirement", retired: "retirement",
        disabled: "disability", disabilities: "disability",
        immigrants: "immigrant", visas: "visa", card: "card",
        working: "work", worked: "work", works: "work", job: "work", employed: "work",
        earning: "earnings", earn: "earnings", earned: "earnings", income: "income",
        premiums: "premium", hearings: "hearing", appeals: "appeal", appealing: "appeal",
        payments: "payment", paid: "paid", paying: "payment",
        widow: "widow", widowed: "widow", surviving: "survivor",
        calculate: "calculator", estimate: "calculator", estimator: "calculator"
    };

    function stem(w) {
        if (SYN[w]) return SYN[w];
        if (w.length > 4 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
        return SYN[w] || w;
    }

    function words(text) {
        var out = [];
        text.split(/[^a-z0-9]+/).forEach(function (w) {
            if (!w || STOP[w]) return;
            stem(w).split(" ").forEach(function (x) { if (x && !STOP[x]) out.push(x); });
        });
        return out;
    }

    // Scores every topic: phrase matches count most, then shared meaningful words.
    // Returns topics sorted by score so a close second topic can be offered as related.
    function rankTopics(q) {
        var text = norm(q);
        var qWords = words(text);
        var qSet = {};
        qWords.forEach(function (w) { qSet[w] = true; });
        var ranked = TOPICS.map(function (t) {
            var score = 0;
            var covered = {};
            t.kw.forEach(function (k) {
                var kk = k.replace(/[^a-z0-9 '\-]/g, function (c) { return "\\" + c; });
                var re = new RegExp("(^|[^a-z0-9])" + kk + "($|[^a-z0-9])");
                if (re.test(text)) {
                    score += (k.indexOf(" ") !== -1 || k.indexOf("-") !== -1) ? 4 : (k.length >= 6 ? 3 : 2);
                    words(k).forEach(function (w) { covered[w] = true; });
                }
            });
            var kwWords = {};
            t.kw.forEach(function (k) { words(k).forEach(function (w) { kwWords[w] = true; }); });
            Object.keys(qSet).forEach(function (w) {
                if (kwWords[w] && !covered[w]) score += 1.5;
            });
            return { t: t, score: score };
        }).filter(function (r) { return r.score > 0; });
        ranked.sort(function (a, b) { return b.score - a.score; });
        return ranked;
    }

    function findTopic(q) {
        var r = rankTopics(q);
        return r.length && r[0].score >= 1.5 ? r[0].t : null;
    }

    function looksLikeSSN(q) {
        return /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/.test(q) || /\b\d{9}\b/.test(q);
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }

    function link(href, text, external) {
        var a = el("a", null, text);
        a.href = href;
        if (external) { a.target = "_blank"; a.rel = "noopener"; }
        return a;
    }

    var launcher, panel, log, input, lastFocus;

    function addMsg(kind) {
        var m = el("div", "ssa-chat-msg ssa-chat-" + kind);
        log.appendChild(m);
        return m;
    }

    function botText(text) {
        var m = addMsg("bot");
        m.appendChild(el("p", null, text));
        scroll();
        return m;
    }

    function scroll() { log.scrollTop = log.scrollHeight; }

    function answer(q) {
        var u = addMsg("user");
        u.appendChild(el("p", null, q));

        if (looksLikeSSN(q)) {
            botText("Please don't share your Social Security number or other personal details here. This helper doesn't need them. Try asking about a topic, like payment dates or replacing a card.");
            return;
        }

        var ranked = rankTopics(q);
        var t = ranked.length && ranked[0].score >= 1.5 ? ranked[0].t : null;
        var m = addMsg("bot");
        if (!t) {
            m.appendChild(el("p", null, "I'm not sure about that one. I can help with payment dates, replacement cards and first SSNs for immigrants, SSI, SSDI and the Trial Work Period, retirement and claiming age, spouse, divorced-spouse and survivor benefits, overpayments, Medicare and IRMAA, taxes, the SSA-1099, my Social Security, appeals, and our calculators."));
            var p = el("p");
            p.appendChild(document.createTextNode("You can also search "));
            p.appendChild(link("https://www.ssa.gov/site/search/?q=" + encodeURIComponent(q), "SSA.gov", true));
            p.appendChild(document.createTextNode(" or see discussions on "));
            p.appendChild(link(REDDIT + "search/?q=" + encodeURIComponent(q) + "&restrict_sr=1", "r/SocialSecurity", true));
            p.appendChild(document.createTextNode("."));
            m.appendChild(p);
            scroll();
            return;
        }
        m.appendChild(el("p", null, t.a));
        var links = el("p", "ssa-chat-links");
        if (t.guide) {
            links.appendChild(link(t.guide[0], "Guide: " + t.guide[1]));
        }
        if (t.src) {
            if (links.childNodes.length) links.appendChild(el("span", "ssa-chat-sep", " · "));
            links.appendChild(link(t.src[0], "Official: " + t.src[1], true));
        }
        m.appendChild(links);
        var related = ranked.slice(1).filter(function (r) { return r.score >= Math.max(2, ranked[0].score * 0.5); }).slice(0, 2);
        if (related.length) {
            var rel = el("p", "ssa-chat-related");
            rel.appendChild(document.createTextNode("Related: "));
            related.forEach(function (r, i) {
                if (i) rel.appendChild(document.createTextNode(" · "));
                var rb = el("button", "ssa-chat-chip", relatedLabel(r.t));
                rb.type = "button";
                rb.addEventListener("click", function () { showTopic(r.t); });
                rel.appendChild(rb);
            });
            m.appendChild(rel);
        }
        if (t.reddit) {
            var r = el("p", "ssa-chat-reddit");
            r.appendChild(document.createTextNode("Community discussion (not official): "));
            r.appendChild(link(t.reddit[0], "r/SocialSecurity – " + t.reddit[1], true));
            m.appendChild(r);
        }
        scroll();
    }

    var LABELS = {
        payment: "Payment dates", late: "Late payment", replace: "Replacement card", overpayment: "Overpayments",
        spouse: "Spouse and divorced spouse", survivor: "Survivor benefits", ssi: "SSI", ssdi: "SSDI", cola: "2027 COLA",
        retirement: "Retirement", medicare: "Medicare", taxed: "Taxes on benefits", withholding: "Tax withholding",
        "1099": "SSA-1099", account: "my Social Security", appeal: "Appeals", fraud: "Scams", contact: "Contacting SSA",
        immigrant: "Immigrant SSN", twp: "Trial Work Period", earningstest: "Earnings test", breakeven: "Break-even age",
        backpay: "Back pay", credits: "Work credits", familymax: "Family maximum", wep: "WEP and GPO", coordination: "Medicare enrollment",
        tools: "Calculators"
    };
    function relatedLabel(t) { return LABELS[t.id] || t.id; }

    function renderTopic(m, t) {
        m.appendChild(el("p", null, t.a));
        var links = el("p", "ssa-chat-links");
        if (t.guide) links.appendChild(link(t.guide[0], "Guide: " + t.guide[1]));
        if (t.src) {
            if (links.childNodes.length) links.appendChild(el("span", "ssa-chat-sep", " · "));
            links.appendChild(link(t.src[0], "Official: " + t.src[1], true));
        }
        m.appendChild(links);
        if (t.reddit) {
            var r = el("p", "ssa-chat-reddit");
            r.appendChild(document.createTextNode("Community discussion (not official): "));
            r.appendChild(link(t.reddit[0], "r/SocialSecurity – " + t.reddit[1], true));
            m.appendChild(r);
        }
    }

    function showTopic(t) {
        var m = addMsg("bot");
        renderTopic(m, t);
        scroll();
    }

    function open() {
        lastFocus = document.activeElement;
        panel.hidden = false;
        launcher.setAttribute("aria-expanded", "true");
        setTimeout(function () { input.focus(); }, 30);
    }

    function close() {
        panel.hidden = true;
        launcher.setAttribute("aria-expanded", "false");
        launcher.focus();
    }

    // Lets page buttons and the homepage prompt open the helper, optionally with a question.
    window.ssaChatOpen = function (question) {
        if (!panel) return;
        open();
        if (question && String(question).trim()) answer(String(question).trim());
    };

    function wirePagePrompts() {
        document.querySelectorAll("[data-ssa-open-chat]").forEach(function (node) {
            if (node.tagName === "FORM") {
                node.addEventListener("submit", function (e) {
                    e.preventDefault();
                    var f = node.querySelector("input, textarea");
                    var q = f ? f.value : "";
                    if (f) f.value = "";
                    window.ssaChatOpen(q);
                });
            } else {
                node.addEventListener("click", function (e) {
                    e.preventDefault();
                    window.ssaChatOpen(node.getAttribute("data-ssa-question") || "");
                });
            }
        });
    }

    function build() {
        if (document.getElementById("ssa-chat-launcher")) return;

        // Hide the old, unstyled in-page chat boxes so there is only one chat helper.
        document.querySelectorAll("#chatbot-toggle, #chatbot.chatbot-container").forEach(function (n) {
            n.setAttribute("hidden", "");
            n.style.display = "none";
        });

        launcher = el("button", "ssa-chat-launcher");
        launcher.id = "ssa-chat-launcher";
        launcher.type = "button";
        launcher.setAttribute("aria-haspopup", "dialog");
        launcher.setAttribute("aria-controls", "ssa-chat-panel");
        launcher.setAttribute("aria-expanded", "false");
        launcher.setAttribute("aria-label", "Open the Social Security question helper");
        launcher.innerHTML = '<span aria-hidden="true" class="ssa-chat-icon">&#128172;</span><span class="ssa-chat-label">Ask a question</span>';

        panel = el("div", "ssa-chat-panel");
        panel.id = "ssa-chat-panel";
        panel.hidden = true;
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-labelledby", "ssa-chat-title");

        var head = el("div", "ssa-chat-head");
        var title = el("h2", null, "Social Security helper");
        title.id = "ssa-chat-title";
        var x = el("button", "ssa-chat-close", "\u00d7");
        x.type = "button";
        x.setAttribute("aria-label", "Close the question helper");
        head.appendChild(title);
        head.appendChild(x);

        var note = el("p", "ssa-chat-note", "Independent guide, not the Social Security Administration. Answers use a prepared set based on SSA.gov and our guides. Never enter your Social Security number.");

        log = el("div", "ssa-chat-log");
        log.setAttribute("role", "log");
        log.setAttribute("aria-live", "polite");

        var welcome = addMsg("bot");
        welcome.appendChild(el("p", null, "Hi! Describe your situation in your own words, ask a question, or pick one below. Answers come from a prepared set based on SSA.gov pages and our guides; they are not a live lookup."));
        var chips = el("div", "ssa-chat-chips");
        SUGGEST.forEach(function (s) {
            var b = el("button", "ssa-chat-chip", s);
            b.type = "button";
            b.addEventListener("click", function () { answer(s); input.focus(); });
            chips.appendChild(b);
        });
        welcome.appendChild(chips);
        var foot = el("p", "ssa-chat-reddit");
        foot.appendChild(document.createTextNode("Community discussions: "));
        foot.appendChild(link(REDDIT, "r/SocialSecurity", true));
        welcome.appendChild(foot);

        var form = el("form", "ssa-chat-form");
        var label = el("label", "ssa-chat-sr", "Your question");
        label.htmlFor = "ssa-chat-input";
        input = el("input", "ssa-chat-input");
        input.id = "ssa-chat-input";
        input.type = "text";
        input.autocomplete = "off";
        input.placeholder = "Describe your situation or ask a question";
        var send = el("button", "ssa-chat-send", "Send");
        send.type = "submit";
        form.appendChild(label);
        form.appendChild(input);
        form.appendChild(send);
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var q = input.value.trim();
            if (!q) return;
            input.value = "";
            answer(q);
        });

        panel.appendChild(head);
        panel.appendChild(note);
        panel.appendChild(log);
        panel.appendChild(form);

        launcher.addEventListener("click", function () { panel.hidden ? open() : close(); });
        x.addEventListener("click", close);
        panel.addEventListener("keydown", function (e) {
            if (e.key === "Escape") { e.stopPropagation(); close(); }
        });
        launcher.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && !panel.hidden) close();
        });

        document.body.appendChild(launcher);
        document.body.appendChild(panel);

        // On phones the floating button can cover page text, so dock it in the
        // shared header next to the Menu button. Larger screens keep it floating.
        var phone = window.matchMedia("(max-width: 700px)");
        var placeLauncher = function () {
            var row = document.querySelector(".ssa-header .ssa-toprow");
            var menuBtn = row && row.querySelector(".ssa-menu-toggle");
            if (phone.matches && row && menuBtn) {
                if (launcher.parentNode !== row) row.insertBefore(launcher, menuBtn);
                launcher.classList.add("ssa-chat-in-header");
            } else {
                if (launcher.parentNode !== document.body) document.body.appendChild(launcher);
                launcher.classList.remove("ssa-chat-in-header");
            }
        };
        placeLauncher();
        if (phone.addEventListener) phone.addEventListener("change", placeLauncher);
        else if (phone.addListener) phone.addListener(placeLauncher);
        wirePagePrompts();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
    else build();
})();
