---
layout: post
title: "Taxes — Capital Gains, WA State, Step-Up, and QSBS"
author: "Igor Dvorkin"
inprogress: true
comments: true
permalink: /taxes
imagefeaturelocal: raccoon-tax-desk-felt.webp
---

Most of the tax information on the web is a mess. It's confusing because it tries to apply to everyone, and it's often written by non-engineers for non-engineers. This post is the taxes-only slice of my notes — capital gains, Washington State cap-gains mechanics, step-up in basis, retirement-account mechanics (IRAs, 401(k)s, Roth, 529s), and related tax-code levers for a software engineer's life.

{% include local_image_float_right.html src="raccoon-tax-desk-felt.webp" alt="Felt raccoon in rainbow glasses, a grey suit and a tie, signing a TAX form at a desk with two calculators and stacks of gold coins" %}

For RSUs, metrics, health insurance, and money philosophy, see the companion [money post](/money). Stock options are in [stock concentration](/stock-concentration#stock-options). To run your own numbers against the tables below, use the [capital gains calculator](https://idvorkin-ai-tools.github.io/cap-gains-explainer/) — same 2026 federal figures, same WA kinks, with wages as a slider so you can watch a salary eat the 0% bracket.

<!-- prettier-ignore-start -->

<!-- vim-markdown-toc-start -->

- [Hannah — assumptions](#hannah--assumptions)
- [Taxable income, and capital gains](#taxable-income-and-capital-gains)
- [Rates Taxes and Savings](#rates-taxes-and-savings)
  - [Marginal vs Average Tax Rate](#marginal-vs-average-tax-rate)
  - [Short vs Long term capital gains](#short-vs-long-term-capital-gains)
  - [Washington State Capital Gains Tax](#washington-state-capital-gains-tax)
  - [Step-Up in Basis at Death - The Ultimate Tax Escape](#step-up-in-basis-at-death---the-ultimate-tax-escape)
  - [No load index funds and ETFs](#no-load-index-funds-and-etfs)
- [IRAs Non-Taxable Saving Accounts](#iras-non-taxable-saving-accounts)
  - [IRAs vs 401Ks](#iras-vs-401ks)
  - [RMDs Required Minimum Distributions](#rmds-required-minimum-distributions)
  - [IRA vs Roth IRA](#ira-vs-roth-ira)
  - [IRA and Roth IRA contribution limits](#ira-and-roth-ira-contribution-limits)
  - [Back door Roth](#back-door-roth)
  - [The pro-Rata rule](#the-pro-rata-rule)
  - [529s](#529s)
- [Tax-placement Q&A](#tax-placement-qa)
- [Standard deduction + 0% LTCG](#standard-deduction--0-ltcg)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Hannah — assumptions

Everything here assumes you're roughly in Hannah's shoes: a software engineer at a big company, maxing a 401k, earning too much to contribute to a Roth, with a 35% federal marginal rate and 15% long-term capital gains rate. Retirement-account mechanics (IRAs, 401(k)s, Roth rules, 529s) are covered below — the RSU grants and money philosophy live on the [money post](/money), stock options in [stock concentration](/stock-concentration#stock-options).

## Taxable income, and capital gains

Income is the money you make. That starts by being your wages, but as you get assets like stocks, bonds and houses, things get a bit more complex. Let's start with easy sources of income:

Wages + Bonus: What you're paid at work; you pay the marginal tax rate.
Interest on Savings and Bonds and Stock Dividends: What you're paid to hold an investment (to assume the risk); you pay the marginal tax rate (most stock dividends are "qualified" and get the lower capital-gains rate).

Capital Gains: If you have assets (houses, shares of companies), you may not get interest, but the asset can appreciate. You need to pay tax on those gains. In general capital gains can be short (STCG) or long term (LTCG), with short term being at the marginal tax rate, and long term having tax benefits (Hannah: 15% LTCG, vs 35% marginal tax rate).

When retired, you need to get money out of your savings, which you can do by taking interest/dividends or by selling assets. When selling assets, you pay capital gains. This raises a question: should you keep your capital gains inside or outside your IRAs (where they have tax-free growth)?

## Rates Taxes and Savings

### Marginal vs Average Tax Rate

Taxes are like a step function. From 0 - K1 you pay rate t1, From K1 - K2 you pay rate t2, etc. The marginal tax rate is how much tax you pay on every extra dollar you make, E.g. the tax rate in the maximum step. By contrast, your average tax rate is the total taxes/total income, which can be significantly less than the marginal tax rate depending on how far over the step function you are.

{%include blob_image.html src="taxrate.jpeg" %}

### Short vs Long term capital gains

Short-term capital gains are the same as income, but long-term capital gains (assets held longer than a year) are taxed at a lower rate:

Below is tax rate by taxable income in 2026.

| Tax Rate | Married Filing Jointly |
| -------- | ---------------------- |
| 0%       | Up to $98,900          |
| 15%      | $98,900 to $613,700    |
| 20%      | Above $613,700         |

### Washington State Capital Gains Tax

Washington has a state-level long-term capital gains tax, enacted by [ESSB 5096 (2021)](https://lawfilesext.leg.wa.gov/biennium/2021-22/Pdf/Bills/Session%20Laws/Senate/5096-S.SL.pdf) and upheld as an excise tax — not an income tax — by the WA Supreme Court in [Quinn v. State (2023)](https://www.courts.wa.gov/opinions/pdf/1004200.pdf). The 2.9% surcharge tier was added by [ESSB 5813 (2025)](https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bill%20Reports/Senate/5813-S.E%20SBR%20FBR%2025.pdf), retroactive to Jan 1, 2025. Schedule below is the **2025** one. DOR has since set the 2026 deduction at [$290,000](https://dor.wa.gov/node/151401#Amount), so for a 2026 sale the WA figures here run up to about $1,200 high.

| Annual LTCG (before the deduction)       | WA rate                    |
| ---------------------------------------- | -------------------------- |
| $0 – $278,000 (standard deduction)       | 0%                         |
| $278,001 – $1,278,000                    | 7%                         |
| $1,278,001+ (deduction + $1M, unindexed) | 9.9% (7% + 2.9% surcharge) |

Authority: [RCW 82.87.040](https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.040) (rate plus the 2.9% surcharge on gains more than $1M over the deduction) · [RCW 82.87.060](https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.060) ($250,000 statutory deduction — per individual, **not** doubled for MFJ) · [RCW 82.87.150](https://app.leg.wa.gov/RCW/default.aspx?cite=82.87.150) (annual CPI indexing, which is what lifted $250K to $278K) · [WA DOR — Capital Gains Tax](https://dor.wa.gov/taxes-rates/other-taxes/capital-gains-tax) · [WA DOR — Tiered rates special notice](https://dor.wa.gov/forms-publications/publications-subject/special-notices/new-tiered-rates-washingtons-capital-gains-tax).

The tax applies to individuals, including those with ownership interests in pass-through or disregarded entities that sell or exchange long-term capital assets. Key exemptions:

- Real estate (separately covered by the real-estate excise tax)
- Retirement accounts (IRAs, 401(k)s) and assets held inside them
- Some family-owned small business stock, timber, livestock, commercial fishing privileges

Note: WA follows the federal [§1202 QSBS exclusion](https://www.law.cornell.edu/uscode/text/26/1202): gain that's excluded federally [isn't taxed by WA either](https://dor.wa.gov/taxes-rates/other-taxes/capital-gains-tax/frequently-asked-questions-about-washingtons-capital-gains-tax).

**Hypothetical worked example** — a married-filing-jointly household already above $613,700 of taxable income on wages, so the 20% rate and [NIIT](https://www.irs.gov/individuals/net-investment-income-tax) apply to the full gain. Federal LTCG at 20% (top bracket, MFJ > $613,700 taxable income — [Rev. Proc. 2025-32 §4.03](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf)) + 3.8% NIIT = 23.8%. Realizations chosen to sit **at or just past the WA step-function kinks** so the marginal bite is visible:

| LTCG realized | Where it sits                                       | Total    | **Effective** | **Marginal at this tier** |
| ------------- | --------------------------------------------------- | -------- | ------------- | ------------------------- |
| $278,000      | At the WA exemption ceiling — last dollar free      | $66,164  | 23.8%         | 23.8%                     |
| $300,000      | $22K past the first kink — 7% bites on the excess   | $72,940  | 24.3%         | **30.8%** (+7% WA)        |
| $1,278,000    | At the 9.9% surcharge threshold — last dollar at 7% | $374,164 | 29.3%         | **30.8%**                 |
| $1,300,000    | $22K past the surcharge — 9.9% bites on the excess  | $381,578 | 29.4%         | **33.7%** (+9.9% WA)      |
| $2,000,000    | Well past the surcharge — 9.9% sustained over $722K | $617,478 | 30.9%         | **33.7%**                 |

Two step-functions to notice:

- **NIIT 3.8% at $250K MAGI (MFJ)** — unindexed since enactment, so it triggers for any meaningful LTCG once household MAGI is above the threshold. Baked into the 23.8% federal column above.
- **WA goes 0 → 7% → 9.9%** at $278K and $1.278M. The jump from 23.8% to 30.8% total marginal at the first kink, then 30.8% to 33.7% at the second, is what makes realization-year planning matter.

**Planning implication.** Splitting a $2M realization into two $1M tax years saves about $40K in total: $21K of surcharge, plus $19K from using the $278K deduction twice. Every dollar above the surcharge kink pays 2.9 points more than the dollar just below it. With public stock, just sell part each year; [installment sales](https://www.irs.gov/publications/p537) don't work for publicly traded shares.

**Retirement scenario — living on LTCG with no wage income.** The picture flips dramatically when there's no salary in the mix. Gains stack _above_ ordinary income ([IRC §1(h)](https://www.law.cornell.edu/uscode/text/26/1)), so deleting the wages is exactly what frees up the bottom brackets: a retired MFJ household gets the **0% federal LTCG bracket** (taxable income ≤ $98,900) and the **15%** bracket (up to $613,700) instead of the 20% top rate — [Rev. Proc. 2025-32 §4.03](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf). Example: living on $300K/yr, all from LTCG realizations, MFJ, using the 2026 standard deduction of **$32,200** ([Rev. Proc. 2025-32 §4.14](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf), summarized in the [IRS 2026 inflation-adjustment release](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill)):

| Layer                                               | Math                                   | Tax         |
| --------------------------------------------------- | -------------------------------------- | ----------- |
| Taxable income (after std deduction)                | $300,000 − $32,200 = $267,800          | —           |
| Federal 0% LTCG bracket (≤ $98,900 taxable)         | $98,900 × 0%                           | $0          |
| Federal 15% LTCG bracket ($98,900–$267,800 taxable) | $168,900 × 15%                         | $25,335     |
| Federal NIIT (MAGI $300K; excess over $250K = $50K) | $50,000 × 3.8%                         | $1,900      |
| WA state cap gains (LTCG realized minus $278K)      | ($300,000 − $278,000) × 7% = $22K × 7% | $1,540      |
| **Total**                                           |                                        | **$28,775** |

That's a **9.59% effective rate** on $300K of spending — about 40% of the ~24% the same household pays on the same dollar amount during working years (from the table above). Two mechanics drive the swing:

1. **The 0% LTCG bracket is only accessible without wage income** (wages fill taxable income past $98,900 before any LTCG shows up). Lose your W-2 and the first **$131,100** of realized gains is federally tax-free — the $32,200 standard deduction plus the $98,900 zero-rate ceiling — assuming no other income.
2. **NIIT's $250K threshold is unindexed** — it still bites, but only on the $50K above the threshold, not the full gain. The "always applies at high income" rule loosens to "applies on the margin."

WA state is linear in this range (first $278K free, then 7%), so the state bite stays small.

This is the tax case for timing retirement realizations: every year you draw mostly from LTCG-heavy taxable accounts (vs. ordinary-income sources like traditional-IRA withdrawals or wages-in-transition) captures the 0% bracket once. A retiree with $2M in appreciated stock can walk down ~$300K/yr for ~7 years paying ~10% effective, vs. realizing the same $2M in a single working year at ~30%.

**Benchmark table — effective vs. marginal rates at retirement draw levels.** Same MFJ, all-LTCG, no-wages assumptions as above. The "which taxes are active" column shows why the effective rate climbs: lower brackets fill up one by one as the draw grows, while the marginal rate on the next dollar locks in once all three taxes are active.

| LTCG drawn | Fed LTCG bracket at top | NIIT status                         | WA state bracket          | Total tax | **Effective** | **Marginal on next $** |
| ---------- | ----------------------- | ----------------------------------- | ------------------------- | --------- | ------------- | ---------------------- |
| $200,000   | 15% (taxable $167,800)  | ❌ not yet (MAGI < $250K threshold) | ❌ not yet (LTCG < $278K) | $10,335   | **5.2%**      | 15.0%                  |
| $300,000   | 15%                     | ✅ on $50K excess over $250K        | ✅ 7% on $22K over $278K  | $28,775   | **9.6%**      | 25.8%                  |
| $400,000   | 15%                     | ✅ on $150K excess                  | ✅ 7% on $122K over $278K | $54,575   | **13.6%**     | 25.8%                  |
| $500,000   | 15%                     | ✅ on $250K excess                  | ✅ 7% on $222K over $278K | $80,375   | **16.1%**     | 25.8%                  |

Between $300K and $500K, the marginal on the next dollar is flat at **25.8%** (15% federal LTCG + 3.8% NIIT + 7% WA). What drives the effective rate up is that a smaller share of each incremental dollar lives in the free 0% federal bracket. Below ~$250K MAGI you're in the 5% effective zone (no NIIT, no WA); cross $250K MAGI and NIIT kicks in; cross $278K LTCG and WA kicks in. After both kinks, the climb is linear.

**Why this strategy — the RMD cliff at 75 (73 if you were born before 1960).** The low-effective-rate window isn't permanent. [Required Minimum Distributions](https://www.irs.gov/retirement-plans/retirement-plan-and-ira-required-minimum-distributions-faqs) force withdrawals from traditional IRAs and 401(k)s starting at that age, and those withdrawals hit at **ordinary-income rates** — not LTCG rates. A $5M traditional balance at 75 forces ~$203K/yr out (divisor 24.6), and that $203K stacks on top of any LTCG realized the same year, pushing taxable income into higher brackets. So the decade-ish between retirement and 75 is the window to: (a) spend taxable-brokerage LTCG first at ~5–16% effective, (b) do Roth conversions in low years to drain traditional balances before RMDs, (c) land on 75 with a smaller traditional-IRA balance and manageable RMDs. Skip the window and RMD tax drag shows up forever. See the [RMDs section below](#rmds-required-minimum-distributions) for mechanics.

**Coming in 2028 — millionaires' income tax.** [ESSB 6346](https://lawfilesext.leg.wa.gov/biennium/2025-26/Pdf/Bills/Session%20Laws/Senate/6346-S.SL.pdf) (signed March 30, 2026) layers a 9.9% state income tax on household income above $1M/yr, effective Jan 1, 2028. MFJ couples share a single $1M deduction (not doubled). Credits against WA cap-gains tax and other states' income tax prevent stacking. A legal challenge is in progress; monitor before 2028 planning.

Sources at the federal layer: [Rev. Proc. 2025-32](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf) — §4.03 for the 2026 LTCG breakpoints ($98,900 / $613,700 MFJ), §4.14 for the $32,200 standard deduction · [IRC §1(h)](https://www.law.cornell.edu/uscode/text/26/1) for gains stacking above ordinary income · [IRS — Net Investment Income Tax](https://www.irs.gov/individuals/net-investment-income-tax) for the 3.8% and its unindexed $250K MFJ threshold. [IRS Topic 409](https://www.irs.gov/taxtopics/tc409) is the friendlier read but still shows 2025 amounts — take the numbers from the revenue procedure.

### Step-Up in Basis at Death - The Ultimate Tax Escape

**TL;DR**: When you die, your heirs inherit assets at current market value with ZERO capital gains tax on all appreciation during your lifetime.

This is one of the most powerful provisions in the U.S. tax code. Your beneficiaries receive a "stepped-up basis" - the tax basis resets to market value on your date of death, completely eliminating capital gains.

**Example:**

- You bought stock for $100K
- Worth $5M at death
- Heirs inherit with $5M basis
- They sell for $5M = **$0 capital gains tax**
- Tax savings: ~$1M vs. selling while alive

**Special Benefits for Spouses in Washington State:**

As a community property state, Washington provides a massive advantage - **BOTH halves** of community property get stepped up when one spouse dies. Your surviving spouse can immediately diversify the entire position tax-free.

- Joint purchase: $200K
- Current value: $2M
- First spouse dies: Entire $2M gets new basis
- Surviving spouse sells: **$0 tax** (saves ~$400K)

**When This Makes Sense:**

- You're 65+ or have health issues
- Have other assets for living expenses
- Estate under $15M (2026 exemption)
- Can manage concentration risk

**The "Buy, Borrow, Die" Strategy:**

1. Hold appreciated assets
2. Borrow against them for expenses (loans aren't taxable)
3. Die holding assets (heirs get step-up, sell to repay loans)

**Important Caveats:**

- Federal estate tax applies over $15M per person ([Rev. Proc. 2025-32 §2.14](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf)) — but WA has its own estate tax kicking in at ~$3M per person, with **no spousal portability**, so a married couple wastes the first-to-die's ~$3M exemption unless they set up a credit shelter trust
- Doesn't apply to retirement accounts (401k, IRA)
- Stock could crash before death
- Opportunity cost of holding vs. diversifying

For the trust mechanics that capture both WA exemptions — and where a credit shelter trust trades estate tax saved against the lost second step-up — see [Trusts in Washington: Living Trust & Credit Shelter Trust](/trusts), which also covers revocable living trusts, QTIP, QDOT for non-citizen/green-card spouses, and worked examples.

Remember: Balance tax optimization with actually living your life. Your heirs would prefer you alive and happy over any tax savings.

### No load index funds and ETFs

Funds with zero or almost zero fees. Usually a broad index fund like Fidelity's FZROX and FZILX or an ETF like VTI and ITOT (Note these ETFs have a 0.03% fee, or 300/1,000,000).

ETFs and Mutual Funds (MF) differ primarily in how they handle [Capital Gains and Dividends](https://www.bogleheads.org/forum/viewtopic.php?t=296821).

With an ETF, you pay all capital gains when you sell, meaning you have control to avoid short term capital gains, and potentially long term capital gains when you're at 20% (vs 15%).

With MFs they need to have a capital gains distribution annually as they re-balance the fund. This matters because you need to pay the capital gains on behalf of the mutual fund at distribution time. The capital gains might be short term depending on when the fund bought and sold individual stocks.

Digging a bit deeper, it seems like there are Mutual Fund strategies to [avoid capital gains distributions](https://www.bloomberg.com/graphics/2019-vanguard-mutual-fund-tax-dodge/), but I didn't make the time to understand how effective they are. If I understand this correctly, it's possible FZROX is using a similar strategy as there were [no capital gains distributions in 2020](https://www.wsj.com/market-data/quotes/mutualfund/FZROX), though there were in 2018-2019.

It seems both ETFs and MFs need to distribute dividends, which are often taxed as income. I don't understand why they can't directly re-invest it.

## IRAs Non-Taxable Saving Accounts

An IRA is an account that grows tax-free. The critical value of the IRA is the tax-free growth. With money not in an IRA you have to pay tax twice 1) when you make the money 2) when the money grows.

IRAs have contribution limits, X, Y, Z

IRAs early withdrawal penalties

IRAs hardship withdrawal

TODO show calculation for Roth growth

TODO show calculation for IRA growth

### IRAs vs 401Ks

A 401k is a special IRA that is set up by your employer that has matching (good thing) but usually fewer choices of what you can invest in (bad thing). Otherwise, it's a regular IRA.

### RMDs Required Minimum Distributions

Once you turn 75 (73 if you were born before 1960), the IRS requires you to start taking Required Minimum Distributions (RMDs) each year from traditional retirement accounts like IRAs and 401(k)s. Your RMD is calculated by dividing your account balance at the end of the previous year by a life expectancy factor from IRS tables. For example, at age 73, the divisor is 26.5, so a $5 million balance would result in a required withdrawal of about $188,679 ($5,000,000 / 26.5). Failing to take your RMD on time can lead to steep penalties, so it's essential to plan ahead and integrate RMDs into your overall retirement income strategy.

### IRA vs Roth IRA

IRA you pay no tax on the way in, but you pay tax on the way out. By contrast with Roth you pay tax before making a contribution, but then pay no tax on the way out.

Assuming your tax rate is the same, it doesn't matter which you choose. If your tax rate goes up post retirement, you're better off with a Roth, and if your tax rate goes down, you're better off with an IRA. A few notes:

1. Your tax rate can go up by moving to a state with higher state taxes (e.g. From WA w/0% state tax to HI w/TK% state tax).
2. If you've saved a lot, your marginal tax rate might be the same, but your average tax rate (which will be on your retirement withdrawals) is most likely lower.

### IRA and Roth IRA contribution limits

You're limited to how much you can put in your IRA and Roth. Odds are you can't put money into your Roth IRA because you make too much.

### Back door Roth

Tax law is goofy. You can't deposit money into a ROTH since you're over the limit, but you can take money from your IRA and convert into a Roth IRA. But there's a rub - the Pro-Rata rule.

### The pro-Rata rule

Even though you are using after-tax dollars to transfer money to the Roth IRA, you can't do the math like that. The rules (arbitrary) state that the money you transfer is in the ratio of your IRA before and after-tax contributions.

### 529s

An education-only after-tax savings account. You put in money after tax, get tax-free growth, and can use distributions for your kids' or grandkids' education.

## Tax-placement Q&A

- Should I hold my high risk/high return investments in my taxable or non-taxable accounts?
- My high risk investments are already in non-taxable, should I sell them and swap them with my taxable account?

## Standard deduction + 0% LTCG

If long-term capital gains are your only income, the standard deduction stacks on top of the 0% bracket. For 2026, married filing jointly gets a $32,200 standard deduction and pays 0% federal LTCG on the first $98,900 of taxable income ([Rev. Proc. 2025-32](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf), §4.14 and §4.03). Stacked, that's **$131,100 of appreciated stock sold with zero federal tax** — and Washington adds nothing until $278,000 of gains.

However, in practice, most people will have at least some dividend or interest income from fixed income positions (like bonds, CDs, or high-yield savings). These count toward your taxable income and reduce the amount of capital gains that can be taxed at the 0% rate. Be sure to include all sources of income when planning your withdrawals and tax strategy.
