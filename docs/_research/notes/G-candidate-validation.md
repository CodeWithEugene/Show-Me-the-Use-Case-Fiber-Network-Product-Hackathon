# G. Candidate validation for five white space products

Prepared 4 December 2026 for the "Show Me the Use Case" Fiber Network Product Hackathon (4 to 18 December 2026). It builds on `E-market-research.md` (market facts, Lightning analogues, scoring) and `F-occupied-idea-space.md` (what is already built on Fiber). It does not repeat their figures unless needed.

**How to read this document.** Every number carries a URL and a date. "Date unconfirmed" means the page showed none. "(snippet)" means the page refused automated fetching and the figure comes from a search summary, so check it before it goes into a deck. Company traction numbers are self reported. Where sources conflict, both are shown. Two load bearing claims (the Sablier shutdown post and the Sablier stream analysis) were fetched and checked directly on 4 December 2026. The rest were collected by research passes run the same day, each covering one or two candidates.

**The test applied to every candidate.** Fiber has to beat the obvious baseline, which is a database ledger run by the operator plus an M-Pesa (or GoPay, DANA, bank) payout at the end. Fiber genuinely wins only when one or more of these hold.
1. The two parties do not share a trusted ledger operator, so a ledger entry is just a promise.
2. Payments are frequent and small enough that per payment fees or minimums matter.
3. Value crosses a border or a currency, where local rails are slow or expensive.
4. A party needs to be able to claim money without the other side's cooperation (a signed channel state the worker holds and can settle unilaterally).
5. The payment is conditional (hold invoice, HTLC).

---

## 0. TL;DR

1. **Across all five candidates, the documented pain is almost never payment granularity.** It is non payment (employers, counties, clients), fees and FX on cross border payouts, and ability to pay (farmers). Per minute streaming is a mechanism, not the value. The product has to sell the value (guaranteed, prefunded, instantly claimable pay) and use streaming as the proof.
2. **The crypto streaming precedent is a warning.** Sablier, one of the two leading streaming protocols, entered maintenance mode on 13 July 2026 and wrote "Money streaming turned out to be a feature inside other products" ([Sablier, 13 Jul 2026](https://blog.sablier.com/sablier-labs-is-entering-maintenance-mode)). Its own analysis of 534,803 streams found only $5.0M of $42.96M stablecoin volume (about 12%) went through Flow, its payroll and recurring product ([Sablier, 19 Feb 2026](https://blog.sablier.com/analyzing-500k-vesting-streams-patterns-and-insights)). No documented case of per minute streaming for real hourly wages at scale was found.
3. **Fiat earned wage access is a real, funded, profitable category, and it sells access before payday, not granularity.** Wagely (Indonesia) says it is profitable after $120M+ disbursed ([Asia Business Outlook, 28 Aug 2025](https://www.asiabusinessoutlook.com/news/wagely-hits-profitability-after-120m-wage-disbursal-nwid-9602.html)). The US CFPB found the average EWA user withdraws about 27 times a year ([CFPB, 18 Jul 2024](https://www.consumerfinance.gov/data-research/research-reports/data-spotlight-developments-in-the-paycheck-advance-market/)), roughly every two weeks, not every minute.
4. **Legal tender rules block paying wages in a stablecoin in both countries.** Kenya's Employment Act s.17 says wages are paid "in the currency of Kenya" and Indonesia's PP 36/2021 requires rupiah. Stablecoin can be the escrow and settlement rail between businesses, but the worker must legally receive KES or IDR. Independent contractors paid by foreign clients (candidate 2) are outside the Employment Act, which makes that candidate legally cleaner.
5. **Honest ranking.** (1) Prefunded per minute pay for cross border hourly contractors. (2) Prefunded shift wages for casual workers, sold to staffing agencies and event or hospitality operators. (3) Agriculture pay per use. (4) Digital chama or arisan. (5) Community health promoter stipends. Candidates 1 and 2 share one engine, so the recommended build is a single product that leads with one wedge and shows the other as the roadmap. Section 7 explains.

---

## 1. Candidate 1. Streamed shift wages for casual and shift workers

**Concept.** An employer or staffing agency prefunds a shift. The wage accrues to the worker per minute worked and the worker cashes out at shift end.

### 1.1 Market size

**Kenya**

| Fact | Source |
|---|---|
| 822,100 new jobs in 2025, over 87% informal. Total employment 21.6M excluding small scale agriculture, up from 20.8M. Construction about 283,300 jobs | [The Star, 30 Apr 2026](https://www.the-star.co.ke/news/2026-04-30-economy-creates-822100-new-jobs-despite-slowdown) |
| Conflict. Capital FM headline says 882,100 jobs. Formal wage employment is 3.3M (+2.8%) in The Standard and 3.5M (+4%) in The Star | [Capital FM, date unconfirmed](https://capitalfm.africa/kenya-adds-717000-jobs-in-2025/), [The Standard, 3 May 2026](https://www.standardmedia.co.ke/business/amp/nairobi/article/2001546935/mwaura-nine-in-10-new-jobs-created-in-2025-were-informal) |
| Informal employment 18.1M. Trade plus hotels and restaurants hold about 10.7M informal jobs | [The Standard, 2026, exact date unconfirmed](https://standardmedia.co.ke/business/amp/opinion/article/2001548953/kenyas-181-million-informal-workers-hold-the-future-of-pensions) |
| Security guards. PSRA counts over 100,000 registered officers, the Interior Ministry said over 900,000 in 2023, unions said over 1M in May 2026. A tenfold spread | [The Standard, 2026](https://www.standardmedia.co.ke/business/amp/national/article/2001543963/regulator-shuts-27-illegal-security-firms-in-nationwide-crackdown), [Kenyans.co.ke, 2023](https://www.kenyans.co.ke/news/91065-kindiki-unveils-mandatory-training-security-numbers-watchmen), [The Standard, May 2026](https://standardmedia.co.ke/business/amp/national/article/2001546962/private-security-guards-fault-regulator-over-pay-working-conditions) |
| Gap. No KNBS count of casual or daily wage workers was found. It would need the employment status tables of the Economic Survey 2026. Hospitality, events, warehouse and flower farm workforce sizes were not found | none |

**Indonesia**

| Fact | Source |
|---|---|
| August 2025, informal workers were 57.80% of 146.54M employed, about 84.58M | [BPS, 5 Nov 2025](https://www.bps.go.id/id/pressrelease/2025/11/05/2479) |
| February 2026, 147.67M employed, 87.74M (59.42%) informal | [CNN Indonesia, 5 May 2026](https://www.cnnindonesia.com/ekonomi/20260505185105-92-1355431/pekerja-informal-di-ri-capai-87-juta-orang-mayoritas-wirausaha) |
| Casual workers (pekerja bebas) were 5.33% of employed in agriculture and 3.74% outside it, which our own arithmetic puts at roughly 7.9M and 5.5M. Check against BPS "Keadaan Pekerja" (26 Jun 2026) | [GoodStats, 2026](https://data.goodstats.id/statistic/persentase-penduduk-bekerja-menurut-status-pekerjaan-februari-2026-HHXuy) |
| Ojol drivers. Kemenhub said "more than 7 million" in July 2025, while the same official also cited "more than 1 million". Grab has 3.7M registered with 700,000 to 800,000 active monthly. Gojek had about 3M at end 2025 | [Bisnis, 24 Jul 2025](https://ekonomi.bisnis.com/read/20250724/98/1896368/kemenhub-matangkan-aturan-komisi-tarif-ojol-driver-pilih-20), [Databoks, 2026](https://databoks.katadata.co.id/transportasi-logistik/statistik/6acca4a56344e/jumlah-mitra-pengemudi-gojek-periode-2021-2025) |

**Earned wage access (EWA) market.** Paid analyst estimates for 2025 range from $7.1B ([Fortune Business Insights, 2025/26](https://www.fortunebusinessinsights.com/industry-reports/earned-wage-access-market-114221)) and $7.83B ([Mordor, undated](https://www.mordorintelligence.com/industry-reports/earned-wage-access-ewa-platform-market)) to $14.2B ([Market Intelo, undated](https://marketintelo.com/report/earned-wage-access-market)). Market.us puts 2024 at $6.2B ([Market.us, undated](https://market.us/report/earned-wage-access-market/)). Treat all as soft, the spread is about twofold.

### 1.2 Pain evidence

The pattern in every dated story is weeks or months of no pay at all, not slow settlement of pay that was released.

| Story | Source |
|---|---|
| Affordable Housing Programme, Kapsabet. Workers unpaid for 21 days blocked a highway. "I do not have a single coin in my pockets" | [Kenyans.co.ke, 24 Aug 2026](https://www.kenyans.co.ke/news/126448-affordable-housing-workers-protest-over-three-weeks-unpaid-wages-kapsabet) |
| Affordable Housing, Eldoret (Kidiwa site). Protest over a two month salary delay | [Citizen Digital, Oct 2025](https://citizen.digital/article/affordable-housing-workers-in-eldoret-hold-protests-over-2-month-salary-delay-n371115) |
| Affordable Housing, Kisii. Workers downed tools over about a month of unpaid weekly stipends | [Citizen Digital, Apr 2026](https://citizen.digital/article/workers-at-kisiis-affordable-houses-down-tools-over-unpaid-dues-n380359) |
| Security guards. Some earn KSh 6,000 to 8,000 a month against a roughly KSh 30,000 floor cited in the report. President ordered firms to pay the minimum wage | [The Standard, Aug 2026](https://standardmedia.co.ke/business/amp/national/article/2001554707/ruto-orders-security-firms-to-pay-minimum-wage-warns-of-crackdown) |
| ELRC awarded one guard KSh 169,415 for underpayment | [The Standard, Dec 2025](https://www.standardmedia.co.ke/business/amp/courts/article/2001537304/labour-court-warns-employers-against-underpaying-security-guards) |
| Guards contracted to Bungoma County unpaid for seven months | [The Standard, 2026](https://standardmedia.co.ke/business/amp/western/article/2001550651/guards-turn-the-gates-on-bungoma-county-bosses) |
| 21 counties delayed pay by two months. Over 500 Siaya staff, casuals included, unpaid for two months due to payroll lockouts | [Nation, 2026](https://nation.africa/kenya/counties/salaries-crisis-hits-counties--5569946) |
| Over 200 Kirinyaga casual health workers downed tools | [KNA, Oct 2026](https://www.kenyanews.go.ke/kirinyaga-casual-health-workers-downs-tools/) |
| Talanta Stadium contractor ordered to pay underpayment arrears by 15 Dec 2025 | [Eastleigh Voice, Dec 2025](https://eastleighvoice.co.ke/news/381851/talanta-stadium-contractor-to-face-prosecution-over-workers-death-labour-violations-mutua) |
| Flower farms. No 2025 or 2026 unpaid wage story found. Naivasha farms are moving workers to six month contracts and workers complain about union representation | [The Standard, Jan 2026](https://standardmedia.co.ke/business/amp/rift-valley/article/2001538511/flower-farm-workers-up-in-arms-over-lack-of-representation-by-the-union) |
| Indonesia. A Jakarta casual worker at May Day 2026 said they are paid only when there is work | [IDX Channel, 1 May 2026](https://www.idxchannel.com/news/may-day-2026-buruh-harian-lepas-minta-status-kerja-yang-lebih-pasti/all) |
| Indonesia. About 25,000 workers missing their THR holiday bonus, one firm three months behind on wages | [Bisnis, 3 Mar 2026](https://ekonomi.bisnis.com/read/20260303/12/1957387/buruh-demo-geruduk-kemnaker-besok-4-maret-protes-thr-hingga-phk) |
| Indonesia. KFC workers protested six months of unpaid wages | [Bisnis, 26 Feb 2025](https://ekonomi.bisnis.com/read/20250226/12/1842682/pekerja-kfc-geruduk-kemenaker-hari-ini-teriak-upah-6-bulan-tak-dibayar) |

### 1.3 Regulation

**Kenya**
- **Employment Act 2007 s.17(1).** Wages are paid "in the currency of Kenya", in cash, into a bank or building society account the employee designates, by cheque, postal or money order, or to a person the employee authorises in writing. s.17(2) requires payment on a working day, during working hours, at or near the workplace ([Sheriaplex, date unconfirmed](https://www.sheriaplex.com/kenya-acts/1431-section-17-payment-disposal-and-recovery-of-wages-allowances-etc), consolidated Act at [Kenya Law, 26 Apr 2024](https://new.kenyalaw.org/akn/ke/act/2007/11/eng@2024-04-26)). Mobile money is not named and no enacted amendment adding it was found, although M-Pesa wage payment is widespread in practice (Workpay, FaidiHR below).
- **s.2 casual employee.** Engaged for no more than 24 hours at a time and paid "at the end of each day" ([Kenya Law judgment, 26 Sep 2014](https://new.kenyalaw.org/akn/ke/judgment/keelrc/2014/1311/eng@2014-09-26)). Daily cash out is therefore already the legal default for casuals.
- **s.37 conversion.** Continuous casual work adding to one month converts the worker to monthly terms. Courts disagree on whether that means permanent employment ([Court of Appeal, 8 Nov 2024](https://new.kenyalaw.org/akn/ke/judgment/keca/2024/1583/eng@2024-11-08), [CDH alert, 16 Oct 2025](https://www.cliffedekkerhofmeyr.com/news/publications/2025/Practice/Employment-Law/Employment-law-alert-16-october-When-the-rubber-meets-the-road-ELRCs-stand-on-casualisation-of-labour)). A product that creates a clean record of repeat shifts makes conversion claims easier, which some employers will dislike.
- **Stablecoin wages.** The VASP Act 2025 commenced on 4 November 2025 with CBK over stablecoin issuance and CMA over exchanges ([Kenya Law, 2025](https://new.kenyalaw.org/akn/ke/act/2025/20)). Nothing found makes a stablecoin Kenyan currency, so (inference) a stablecoin wage alone would not satisfy s.17. The worker must receive KES.
- **EWA licensing.** The Business Laws (Amendment) Act 2024 widened "digital credit business" to "non deposit taking credit business" ([CDH, Oct 2025](https://www.cliffedekkerhofmeyr.com/en/news/publications/2025/Practice/Corporate-Commercial/corporate-and-commercial-alert-1-october-The-Central-Bank-of-Kenyas-expanded-net-over-non-deposit-taking-credit-providers)), and the Non Deposit Taking Credit Providers Regulations 2026 replace the 2022 rules ([CDH, 28 Oct 2026](https://www.cliffedekkerhofmeyr.com/news/publications/2026/Kenya/Corporate-Commercial/corporate-and-commercial-alert-28-october-New-rules-for-non-deposit-taking-credit-providers)). 252 lenders are licensed ([AllAfrica, 14 Jul 2026](https://allafrica.com/stories/202607140194.html)). Paying out wages that are already earned and prefunded is not credit. Advancing unfunded wages probably is (inference, needs legal advice).
- **Minimum wage.** LN 164/2024, effective 1 Nov 2024, set the Nairobi general labourer at KSh 16,113.75 a month or KSh 775.39 a day ([The Star, 13 Oct 2024](https://www.the-star.co.ke/news/2024-10-13-new-6-minimum-wage-order-what-workers-will-earn), [WageIndicator, Nov 2025](https://wageindicator.org/salary/minimum-wage/kenya/2182-cities-nairobi-mombasa-and-kisumu)). LN 108 of 26 Jun 2026, backdated to 1 May 2026, raised the general order 12% and agriculture 15%. General labourer in the main cities KSh 18,047.40 a month, night watchman KSh 20,133.72 a month or KSh 966.02 a day ([Kenya Times, 30 Jun 2026](https://thekenyatimes.com/latest-kenya-times-news/watchmen-to-be-paid-ksh20000-as-govt-gazettes-new-minimum-wages/)). A per minute rate of about KSh 2 for a watchman is a useful demo number (KSh 966.02 over an eight hour shift is KSh 2.01 a minute, our arithmetic).

**Indonesia**
- PP 36/2021 Art. 54 requires wages in rupiah, paid directly or through a bank, consistent with Law 7/2011 on Currency. Amended by PP 51/2023 and PP 49/2025 ([BPK, 2021](https://peraturan.bpk.go.id/Details/161909/pp-no-36-tahun-2021), [Hukumonline, 1 Sep 2021](https://www.hukumonline.com/klinik/a/gaji-dibayar-pakai-pulsa-memang-boleh-lt612f7f2c84a04/)).
- Late payment fines (Art. 61) are 5% a day from day 4 to day 8, then 1% a day ([Gadjian, 8 Nov 2022](https://www.gadjian.com/blog/2022/11/08/sanksi-perusahaan-telat-bayar-gaji/), secondary, not checked against PP 49/2025).
- PP 35/2021 Art. 10 allows daily contracts only for under 21 days a month. 21 days or more for three consecutive months converts the worker to permanent (PKWTT) ([Hukumonline, 2021](https://www.hukumonline.com/berita/a/begini-pengaturan-lengkap-pp-pkwt-phk-lt603395220adef)).
- Bank Indonesia bars crypto as a payment instrument (see `E-market-research.md` section 6.2). No EWA specific OJK rule was found. OJK issued POJK 32/2025 on buy now pay later, effective 15 Dec 2025 ([OJK, 2025](https://ojk.go.id/en/berita-dan-kegiatan/siaran-pers/pages/ojk-issues-buy-now-pay-later-practices-regulation.aspx)).

### 1.4 Competitors and funding

**Indonesia EWA**

| Company | Funding and traction | Fees and model | Source |
|---|---|---|---|
| Wagely | $5.6M (Jun 2021), $8.3M (Mar 2022), $23M debt and equity led by Capria (Mar 2024) with about 500,000 workers. Claims profitability, $120M+ disbursed across 3.5M transactions, losses under 0.5%, 1M+ workers, 200+ employers (Aug 2025) | Worker pays a flat "salary ATM charge" of about $1 to $2.50 per withdrawal. Employer repays Wagely at payday. Fees are its only revenue. Cap of 50% of earned pay or Rp3.5M (2021) | [TechCrunch, 8 Jun 2021](https://techcrunch.com/2021/06/08/wagely-an-indonesian-earned-wage-access-and-financial-services-platform-raises-5-6m), [TechCrunch, 15 Mar 2022](https://techcrunch.com/2022/03/15/indonesian-earned-wage-access-platform-wagely-raises-8-3m-as-it-expands-into-bangladesh), [TechCrunch, 3 Mar 2024](https://techcrunch.com/2024/03/03/wagely-funding-indonesia-earned-wage-access/), [Asia Business Outlook, 28 Aug 2025](https://www.asiabusinessoutlook.com/news/wagely-hits-profitability-after-120m-wage-disbursal-nwid-9602.html), [Jakarta Post, 14 Jul 2021](https://www.thejakartapost.com/paper/2021/07/14/wagely-bills-itself-as-on-demand-alternative-to-predatory-lending) |
| GajiGesa | $2.5M seed (Feb 2021), $6.6M pre Series A led by MassMutual Ventures (Nov 2021). Acquired by Kredivo with 350,000+ employee users (Feb 2025). CB Insights estimates deal value $5M to $6M, below the about $9M raised, which suggests a soft landing (unconfirmed) | Employer decides whether to absorb or pass on the fee | [TechCrunch, 3 Feb 2021](https://techcrunch.com/2021/02/03/gajigesa-a-fintech-startup-serving-underbanked-indonesian-workers-raises-2-5-million-seed-round), [TechCrunch, 29 Nov 2021](https://techcrunch.com/2021/11/29/gajigesa-a-fintech-for-unbanked-indonesian-workers-lands-6-6m-pre-series-a), [Jakarta Post, 27 Feb 2025](https://www.thejakartapost.com/business/2025/02/27/kredivo-acquires-earned-wage-access-start-up-gajigesa), [CB Insights, undated](https://www.cbinsights.com/company/gajigesa) |
| Mekari Flex | Part of the Mekari HR suite | Free for employer, "low admin fee" per transaction for worker | [Kontan, undated](https://insight.kontan.co.id/news/ambil-gaji-duluan-kian-diminati-orang) |
| Gajiku, KasbonKu, Gajian Duluan | Nothing citable found | | |

**Indonesia shift staffing**

| Company | Facts | Source |
|---|---|---|
| Staffinc (formerly Sampingan) | $3.9M Series B led by Altara. CB Insights lists $16.1M total and an Oct 2025 Series C (unconfirmed) | [DealStreetAsia, date unconfirmed](https://dealstreetasia.com/stories/staffinc-altara-antler-mynavi-360694) |
| Workmate (formerly Helpster) | $5.2M Series A (2019), $10M Lendable loan (Jul 2021). Attendance, timesheets and worker pay for blue collar staff | [e27, 2 Jul 2021](https://e27.co/workmate-raises-us10m-to-help-businesses-find-manage-quality-blue-collar-workers-20210702/) |

**Kenya and Africa**

| Company | Facts | Source |
|---|---|---|
| Workpay (Kenya) | KSh 645M ($5M) Series A with Visa (Aug 2024). Pays to mobile wallets, GPS timesheet app | [Citizen Digital, 22 Aug 2024](https://citizen.digital/article/kenyan-hr-payroll-start-up-workpay-raises-ksh645m-series-a-funding-n348208), [TechCrunch, 22 Aug 2024](https://techcrunch.com/2024/08/22/kenyan-hr-and-payroll-startup-workpay-lands-visa-as-investor-in-5m-round) |
| Jahazii (Kenya) | $400K pre seed for attendance, shift and payroll for factories and farms, sold through employers | [TechArena, 15 Oct 2025](https://www.techarena.co.ke/2025/10/15/jahazii-raises-400k-to-build-africas-workforce-operating-system) |
| FaidiHR CasualPay (Kenya) | Owner approved casual worker payouts to M-Pesa | [Disrupt Africa, 17 Jul 2023](https://disrupt-africa.com/2023/07/17/kenyas-faidihr-launches-new-platform-to-facilitate-casual-worker-payments/) |
| Power (Kenya) | $3M seed led by DOB Equity | [TechCrunch, about 2023](https://techcrunch.com/?p=2485166) |
| Earnipay (Nigeria) | $4M seed led by Canaan (Feb 2022). Reported layoffs and pivot to business lending in Apr 2025 (secondary, unverified) | [TechCrunch, 17 Feb 2022](https://techcrunch.com/2022/02/17/earnipay-raises-4m-to-help-employees-in-nigeria-get-faster-access-to-their-salaries) |
| Whitepath (Kenya) | Coverage describes a digital lender (Instarcash, Zuricash) fined KES 250,000 by the data protection regulator. No evidence it does EWA. Do not cite it as an EWA competitor | [TechCabal, undated](https://techcabal.com/?p=165169) |
| Fuliza (M-Pesa overdraft) | The real incumbent for wage gaps. KES 1.47T disbursed in the year to March 2026 (+49%), about KES 6B revenue, 17.7M distinct customers. NCBA reports KES 1.24T for calendar 2025 on a different basis. Fees are a 1% access fee plus a daily fee, free for the first three days on loans up to KES 1,000, top band KES 25 a day | [Capital FM, May 2026](https://www.capitalfm.co.ke/business/2026/05/fuliza-loans-jump-49pc-to-sh1-47tn/), [Business Daily, 2026](https://www.businessdailyafrica.com/bd/markets/market-news/ncba-mints-32pc-of-profit-from-fuliza-m-shwari-loans-5407114), [Safaricom, about Sep 2022](https://www.safaricom.co.ke/media-center-landing/press-releases/safaricom-ncba-and-kcb-restructure-fuliza-with-free-daily-fees) |
| Lynk (Kenya, dead) | Facilitated over 50,000 jobs and paid $4.5M to 2,000+ workers, then wound down around 2022 and was absorbed by Eden Life | [TechCabal, 19 May 2022](https://techcabal.com/2022/05/19/what-does-eden-lifes-expansion-to-kenya-mean-for-africas-gig-economy/) |
| Sendy (Kenya, dead) | Shut down Aug 2023 and went into administration | [TechCrunch, 8 Aug 2023](https://techcrunch.com/2023/08/08/kenyan-logistics-startup-sendy-shuts-down-embarks-on-asset-sale/) |
| Remotasks (exited Kenya) | Left Kenya in Mar 2024, workers said wages were left unpaid | [The Standard, Mar 2024](https://standardmedia.co.ke/testbed/sports/business/article/2001491398/popular-online-gig-site-remotasks-ceases-kenyan-operations) |
| Not found | Kazi Connect, Gigl, Kaziflex, StaffIt, Paymi, Kazi, Float, Sote, Pesa-pay, Advans Salary Advance had no citable 2024 to 2026 data | |

**Global EWA**

| Company | Facts | Source |
|---|---|---|
| DailyPay | $175M ($75M+ equity) at $1.75B valuation (Jan 2024). $200M securitisation in Jun 2025 and another $200M in Oct 2026, about $1.4B receivables funding in total. Instant transfer fee $3.49 or less, varies by employer, next day free | [FF News, Jan 2024](https://ffnews.com/newsarticle/funding/dailypay-closes-transactions-totaling-175-million-companys-valuation-increases-by-75/), [Dealroom, Oct 2026](https://dealroom.co/news/160972-dailypay-raises-200m-in-second-abs-lifting-receivables-backed-funding-to/), [DailyPay help, current](https://help.dailypay.com/hc/en-us/articles/115008781688-What-is-the-fee-for-Now-instant-transfer) |
| Stream (formerly Wagestream) | Rebranded Sep 2025 with 3M+ workers and about 2,000 employers. Series D of $90M, total about $228M (Jan 2026 report, PitchBook dates it Sep 2025) | [Finextra, 10 Sep 2025](https://www.finextra.com/pressarticle/106996/wagestream-rebrands-as-stream), [FinTech Global, 20 Jan 2026](https://fintech.global/2026/01/20/stream-raises-67m-to-scale-its-workplace-finance-platform/) |
| Rain | $75M Series B led by Prosus, 2.5M+ workers | [TechCrunch, 8 Apr 2025](https://techcrunch.com/2025/04/08/los-angeles-based-rain-raised-a-75m-series-b-in-another-good-sign-for-fintech) |
| Clair | $23.2M Series B, embedded EWA | [Fortune, 21 May 2025](https://fortune.com/2025/05/21/exclusive-clair-embedded-earned-wage-access-startup-raises-23-2-million-series-b/) |
| Payactiv | 40,000+ businesses, 5M employees, Visa+ payouts (Apr 2025) | [SHRM vendor directory, 2025](https://vendordirectory.shrm.org/company/886703/news/3609677/payactiv-launches-visa-for-fast-timely-access-to-earned-wages) |
| EarnIn | Optional tips plus fast transfer fees, revenue estimates of $94M to $250M (unreliable). Colorado reportedly sued in Aug 2026 (aggregator, unverified) | [Contrary Research, undated](https://research.contrary.com/company/earnin), [Simplify, 2026](https://simplify.jobs/c/Earnin) |

**US regulatory context for EWA.** The CFPB proposed treating EWA as credit, with data showing 27 transactions per worker per year, $3.18 average fee, $68.88 in annual fees and an illustrative 109.5% APR ([CFPB, 18 Jul 2024](https://www.consumerfinance.gov/data-research/research-reports/data-spotlight-developments-in-the-paycheck-advance-market/)). It reversed on 23 Dec 2025, saying employer integrated EWA that uses payroll data and does not debit the worker's account is not credit ([CFPB advisory opinion, 23 Dec 2025](https://files.consumerfinance.gov/f/documents/cfpb_earned-wage-access-advisory-opinion_2025-12.pdf), [MoFo, 7 Jan 2026](https://www.mofo.com/resources/insights/260107-cfpb-reestablishes-position-that-certain-earned-wage)). The New York Attorney General sued DailyPay on 14 Apr 2025, alleging payday lending ([NCLC, 8 May 2025](https://www.nclc.org/resources/dailypay-extracts-hundreds-of-dollars-from-low-wage-workers-pay/)). The UK left employer integrated EWA outside FCA regulation after the Woolard Review ([FCA, 2 Feb 2021](https://www.fca.org.uk/publication/corporate/woolard-review-report.pdf)).

### 1.5 Crypto and stablecoin wage streaming precedent

| Project | What happened | Source |
|---|---|---|
| Sablier | 534,803 streams Jul 2023 to Feb 2026, $42.96M stablecoin volume. Vesting $24.4M, airdrops $13.6M, Flow (payroll and recurring) $5.0M. Entered maintenance mode 13 Jul 2026, saying there is no "venture-scale business in onchain token distribution/money streaming" and that streaming became a feature inside other products. Verified by direct fetch | [Sablier, 19 Feb 2026](https://blog.sablier.com/analyzing-500k-vesting-streams-patterns-and-insights), [Sablier, 13 Jul 2026](https://blog.sablier.com/sablier-labs-is-entering-maintenance-mode) |
| Superfluid | TVL peaked at $74.8M on 5 Apr 2024, fell to $11.0M by end 2025 and about $4M to $5M now. A forum claim of $750M+ streamed is undated and unverified. Named users are DAOs such as Index Coop | [DefiLlama, snapshot Dec 2026](https://defillama.com/protocol/superfluid) |
| LlamaPay | About $33.9M cumulative withdrawn, about $0.8M in the latest 30 days | [DefiLlama, current](https://defillama.com/protocol/llamapay) |
| Bitwage | The "first Lightning payroll" (Dec 2021) was two single salary payouts, not a stream. Paying by the minute was mentioned only as a possibility | [Bitcoin Magazine, 6 Dec 2021](https://bitcoinmagazine.com/business/bitwage-processes-worlds-first-lightning-payroll) |
| Strike | Converts a normal direct deposit into bitcoin, not streaming | [Strike FAQ, current](https://strike.me/faq/how-do-i-direct-deposit-using-get-paid-in-bitcoin/) |
| Deel | $250M paid out in crypto in 2025 to 10,000+ contractors on stablecoins. Batch payroll, value is cross border settlement | [CPA Practice Advisor, 26 May 2026](https://www.cpapracticeadvisor.com/2026/05/26/deel-announces-stablecoin-salary-payouts-new-head-of-crypto/183971/) |
| Rise | $6.3M Series A for stablecoin payroll, batch | [Axios, 20 Nov 2024](https://www.axios.com/pro/fintech-deals/2024/11/20/stablecoin-payroll-startup-rise-6-million) |

**Reading.** Stablecoin payroll that works is batch payroll for cross border contractors. Per second streaming was used mainly for token vesting and grants. No case of per minute streaming for real hourly wages at scale was found.

### 1.6 Who pays and the M-Pesa baseline

- **Who pays.** B2B. Every EWA that survived is sold to employers (Wagely, DailyPay, Stream). Workers pay a flat per withdrawal fee in the Wagely model, employers in others.
- **M-Pesa payout cost.** Business till "Pay to Mobile" fees were cut from 7 August 2026. KSh 101 to 500 went from KSh 7 to KSh 4, KSh 501 to 1,000 from KSh 13 to KSh 7, and the first KSh 100 is free ([The Standard, 2 Aug 2026](https://standardmedia.co.ke/business/amp/business/article/2001554316/safaricom-halves-m-pesa-merchant-fees-in-cbk-led-move)). A third party guide puts B2C bulk payouts at KSh 5 to 13 per payout, paid by the business, with recipients paying nothing and volume rates negotiable ([PaybillKE, 2026](https://paybillke.com/guides/mpesa-business-pricing-summary-2026), official Safaricom table not retrieved). Airtel and Safaricom are in a business wallet price war ([Business Daily, 2026](https://www.businessdailyafrica.com/bd/corporate/companies/airtel-safaricom-locked-in-business-wallet-price-war-5545926)).
- **Implication.** Paying a KSh 966 shift once a day by M-Pesa costs the employer about KSh 7, under 1%. Fiber cannot win on fee for a daily payout.

### 1.7 Honest assessment. Does Fiber beat a ledger plus M-Pesa?

**Where it does not.**
1. The documented pain is employers not paying at all. The employers in the stories (contractors with pending government bills, counties waiting on Treasury, underpaying guard firms) are exactly the ones who will not prefund a shift. Streaming does not create money.
2. Kenyan casuals are already legally owed pay at the end of each day (s.2). Per minute accrual with cash out at shift end adds little beyond what the law already requires, if the employer obeys it.
3. A daily M-Pesa payout costs about KSh 4 to 7. Per minute streaming adds thousands of channel updates nobody asked for, and the CFPB data says workers withdraw about every two weeks.
4. The worker must legally receive KES or IDR, so the stablecoin leg is only escrow and settlement. That adds an off ramp step (Kotani Pay, Yellow Card or similar) between the channel and the worker's wallet.
5. Channel liquidity has to be locked per worker per shift. Fiat EWA providers front the money and recover it at payday, which is why DailyPay has raised about $1.4B of receivables funding. Prefunding is the same treasury problem with extra steps.

**Where it might.**
1. **Unilateral claim.** In a channel, every minute's accrual is a state signed by the employer and held by the worker. If the employer disappears or disputes the shift, the worker can close the channel and take the accrued amount without anyone's cooperation. A database ledger is only a promise from the operator. This is the one property a ledger cannot copy, and it maps directly onto the documented pain (non payment) for the minutes already worked.
2. **Staffing agencies as the trusted prefunder.** If an agency or marketplace requires the client to prefund the shift before workers are dispatched (like Upwork's escrow), the channel turns that prefunding into something workers can verify on their phone during the shift.
3. **Enterprise and VC fit.** Payroll and EWA are familiar to BRI Ventures (BRI is a payroll bank) and the vertical is empty on Fiber (`F-occupied-idea-space.md` section 4).

**Verdict.** Medium. Real pain, real market, empty on Fiber, but the per minute mechanism is not what workers or employers ask for, the legal tender rule forces a KES or IDR payout leg, and the employers who cause the pain will not prefund. The honest pitch is "wage guarantee you can verify and claim yourself", not "pay per minute".

---

## 2. Candidate 2. Cross border hourly remote workers paid per minute

**Concept.** A foreign client opens a channel and pays a Kenyan, Nigerian or Filipino virtual assistant, BPO agent, moderator or tutor per minute while a session or shift runs.

### 2.1 Market size

| Fact | Source |
|---|---|
| Government says Jitume and Ajira created over 300,000 digital jobs in 2025, up from 99,071 in 2022, trained 1.8M youth, Ajira lists 651,000 members. BPO created 19,650 jobs in 2025 against a 10,000 target | [Capital FM via AllAfrica, 8 Sep 2026](https://allafrica.com/stories/202609080096.html) |
| Conflict. Another count says over 40,000 BPO jobs with a 500,000 goal | [Xinhua via The Star MY, 22 Jan 2025](https://www.thestar.com.my/news/world/2025/01/22/40000-jobs-created-in-kenya039s-business-process-outsourcing-sector) |
| Target of "one million digital jobs" by 2026 under MTP IV. No 2026 progress report found | [Outsource Accelerator, 2024, date unconfirmed](https://news.outsourceaccelerator.com/kenya-1-million-digital-jobs/) |
| Treasury cuts mean over 10,000 youth will not be trained in FY2025/26 | [Nation, 2025](https://nation.africa/kenya/business/budget-cuts-hit-president-ruto-s-youth-digital-jobs-projects--4948394) |
| ILO survey. 44% of Kenyan online freelancers live in Nairobi | [AllAfrica, 8 Sep 2026](https://allafrica.com/stories/202609080096.html) |
| Kenya held 0.94% of global online labour supply in 2019, top in Sub Saharan Africa (old) | [Oxford Internet Institute, 2019](https://geonet.oii.ox.ac.uk/blog/mapping-the-availability-of-online-workers/) |
| Over 1.5M Kenyans reportedly earn in USD, GBP or EUR, mostly via PayPal (press figure, unaudited) | [Tekedia, Jul 2025](https://www.tekedia.com/safaricom-integrates-paypal-withdrawals-into-m-pesa-app-to-target-kenyas-freelance-economy/) |
| Philippines. About 1.5M online freelancers (2021 PIDS figure repeated without new method). 9.86M gig workers, 22% of employed (PSA 2021) | [Radar PH, 2025](https://radar.ph/?p=5066), [TESDA LMIR, 2023](https://tesda.gov.ph/Uploads/File/LMIR/2023/LMIR%20No.%202%20Navigating%20the%20Future%20Work%20-%20Steering%20the%20Gig%20Economy%20Through%20Skills%20Development.pdf) |
| Stripe survey (from `E-market-research.md`). 68% of Sub Saharan independent workers would accept stablecoin payouts, 22% already do, 35% cite fees or FX as the biggest payout problem, 26% cite delays | [EdgeX summary of Stripe, date per E](https://pro.edgex.exchange/en-US/news/article/stripe-survey-african-workers-stablecoin-payouts) |

### 2.2 Pain evidence (fees, holds, non payment)

| Fact | Source |
|---|---|
| Upwork moved new contracts to a variable freelancer fee of 0 to 15% in May 2025, older contracts about 10%, Connects $0.15 each. Hackernoon headline "Upwork fees are basically vibes now" | [Upwork, 2026 (403, secondary copies)](https://www.upwork.com/resources/is-upwork-free), [Hackernoon, 2025](https://hackernoon.com/upwork-fees-are-basically-vibes-now) |
| Upwork releases hourly earnings five days after the client's payment is processed, billed weekly. M-Pesa withdrawal exists for Kenya | [Upwork help, current](https://support.upwork.com/hc/en-us/articles/211063668-Upwork-Hourly-Protection) |
| Fiverr takes a flat 20% and clears funds 14 days after completion. A competitor estimates 24 to 28% all in after withdrawal and FX | [Fiverr help, current](https://help.fiverr.com/hc/en-us/articles/34069565843985), [Raenest, date unconfirmed](https://www.raenest.com/blog/how-to-withdraw-money-from-fiverr-a-complete-guide-for-freelancers) |
| PayPal to M-Pesa carries a 3% conversion fee. In app PayPal withdrawals launched 23 Jul 2025. Blogs estimate 5 to 7% all in (unsourced) | [Safaricom T&Cs, Feb 2023](https://www.safaricom.co.ke/images/Downloads/PayPal-TsCs-February-2023.pdf), [HapaKenya, 23 Jul 2025](https://hapakenya.com/2025/07/23/safaricom-enables-paypal-withdrawals-via-the-m-pesa-app/), [Jobbers, date unconfirmed](https://www.jobbers.io/kenyas-digital-economy-m-pesa-mobile-money-international-freelance-platforms/) |
| Payoneer charges $29.95 a year below $6,000 received in 12 months, 1.2 to 4% on non local currency withdrawals, $1.50 same currency bank withdrawals | [Payoneer pricing, current](https://www.payoneer.com/about/pricing/) |
| Kenyan freelancers report PayPal locking accounts after client payments for "suspicious activity" | [Business Today, date unconfirmed](https://businesstoday.co.ke/paypal-nightmare-experiences-leave-kenyan-writers-online-freelancers-broke-distressed/) |
| Remote's 2025 report says 85% of freelancers are paid late at least sometimes | [Remote, 2025](https://remote.com/blog/contractor-management/reversing-late-payment-culture) |
| IPSE (UK) 50% of freelancers did work never paid for, up from 43% in 2018 | [IPSE, date unconfirmed](https://www.ipse.co.uk/policy/research/financial-wellbeing/late-payment-within-the-self-employed-sector.html) |
| Knab (Netherlands) 48% face late payment, 18 days late on average | [NL Times, 26 Oct 2025](https://nltimes.nl/2025/10/26/nearly-fifth-freelancers-face-financial-problems-due-late-payments) |
| Freelancers Union 71% struggled to collect, 34% never paid for some work (2015 data) | [Freelancers Union, 2015](https://onlabor.org/wp-content/uploads/2017/05/FU_NonpaymentReport_r3.pdf) |
| Sama's Facebook moderators took home as little as $1.50 an hour, about $2.20 after the exposé. In Apr 2026 the labour court ruled for 187 former moderators seeking $1.6B | [TIME, Feb 2022](https://time.com/6147458/facebook-africa-content-moderation-employee-treatment/), [AllAfrica, Apr 2026](https://allafrica.com/stories/202604270163.html) |
| An Appen tasker earned "$16 a day, or $2 per hour" | [AllAfrica, 8 Sep 2026](https://allafrica.com/stories/202609080096.html) |
| Gap. No Kenya specific survey of unpaid freelancers found | none |

### 2.3 Competitors and funding

| Company | Facts | Source |
|---|---|---|
| Deel | Stablecoin payouts with BVNK from spring 2024, 10,000+ contractors in 100+ countries opted in. Later added a Stripe and Bridge stablecoin wallet and card | [BVNK, 2024](https://www.bvnk.com/blog/deel-teams-up-with-bvnk), [Stripe, 2025](https://stripe.com/newsroom/news/stripe-powers-new-deel-card-that-lets-contractors-spend-their-earnings-in-stablecoins-globally) |
| Raenest (Geegpay) | $11M Series A led by QED, $14.3M total | [TechCrunch, 11 Feb 2025](https://techcrunch.com/2025/02/11/qed-leads-11m-investment-in-nigerian-fintech-raenest) |
| Grey | $2M seed (2022), nearly 2M users (2025) | [TechCrunch, 29 Aug 2022](https://techcrunch.com/2022/08/29/nigerias-grey-raises-2m-for-cross-border-payments-play-and-regional-expansion), [Semafor, 13 Feb 2025](https://www.semafor.com/article/02/13/2025/nigeria-born-banking-startups-target-emerging-market-gig-workers) |
| Superfluid, Sablier | Per second streaming exists, but neither handles tax or worker classification, and freelancer adoption data is absent | [Beancount, 15 Jul 2026](https://beancount.io/blog/2026/07/15/streaming-payroll-superfluid-sablier-per-second-wage-expense-guide) |
| On Fiber | Serio (freelance escrow with payouts) is a live hackathon competitor, plus fiber-escrow, PactAgent and L1 escrow projects (`F-occupied-idea-space.md` section 4) | F |
| Not found | Any mainstream product paying African freelancers per minute | |

### 2.4 Regulation

- Independent contractors paid by foreign clients are not employees under Kenya's Employment Act, so the s.17 legal tender rule does not apply to the contract itself (inference). The VASP Act 2025 governs the wallet and off ramp provider ([Kenya Law, 2025](https://new.kenyalaw.org/akn/ke/act/2025/20)).
- Kenya replaced its 1.5% digital services tax with a Significant Economic Presence Tax (effective 3% of gross turnover) in Dec 2024, the Finance Act 2025 removed the KES 5M threshold ([EY, 16 Jul 2025](https://taxnews.ey.com/news/2025-1498-kenya-enacts-finance-act-2025)), and final SEPT regulations came in Legal Notice 188 of 2026 ([KPMG, Oct 2026](https://kpmg.com/us/en/taxnewsflash/news/2026/10/kenya-final-regulations-significant-economic-presence-tax.html)). This falls on foreign platforms, not on worker income.
- In Indonesia, foreign clients paying Indonesian freelancers would still need a rupiah payout through a licensed partner (see `E-market-research.md` section 6.2).

### 2.5 Who pays

The client pays the worker, so the fee can sit with the client (B2B, like Deel's per contractor fee) or as a spread on the worker's cash out. Target clients are small foreign businesses with direct, ongoing VA or support contracts that sit outside Upwork, not one off gigs.

### 2.6 Honest assessment

**Where Fiber does not beat the baseline.**
1. The biggest costs are platform cuts (0 to 20%) and the FX and cash out spread (3% or more). Paying per minute removes neither if the worker still sells RUSD for KES through an off ramp.
2. Clients use Upwork and Fiverr for discovery, dispute resolution and trust. A Fiber channel asks the client to hold a stablecoin and fund a channel, which is heavier than a card.
3. Deel already pays 10,000+ contractors in stablecoins with tax and compliance attached.
4. Demand for per minute pay specifically is unproven. Fees, holds and late payment are proven.

**Where it genuinely does.**
1. **No shared trusted ledger.** Client and worker are in different countries under different courts. A ledger run by either side, or by a startup, is a promise. A channel state signed per minute is money the worker can claim unilaterally. The worst case for the worker drops from "weeks of unpaid work" to "one minute".
2. **Cross border and stablecoin native.** This is where `E-market-research.md` section 4.3 says channels beat L1 transfers, and where Sub Saharan workers already accept stablecoins (Stripe survey).
3. **High frequency.** A 40 hour week is 2,400 one minute payments. That is noise on Fiber and absurd on any L1 or card rail.
4. **Legal fit.** Contractors avoid the Employment Act legal tender rule that hurts candidate 1.
5. **Demo.** A live session timer with money visibly moving and a "client walked away, worker closes channel and keeps everything earned" moment is easy to show and uses a real channel property, which matters to judges who are Fiber core engineers.

**Verdict.** Best Fiber fit of the five. Weaknesses are thinner Kenya specific demand evidence, adjacency to crowded freelance escrow on Fiber (Serio), and a weaker story for Indonesian VCs unless the Indonesian online worker base is added. Must be clearly differentiated from milestone escrow (time metered, not milestone based).

---

## 3. Candidate 3. Agriculture pay per use in Kenya

**Concept.** Farmers pay per crate per day for cold storage, per minute for a solar pump, per kg at a posho mill, or per acre for tractor hire.

### 3.1 Market and pricing

| Service | Facts | Source |
|---|---|---|
| SokoFresh cold storage (Kenya) | $500K four year UNCDF loan backed by the Bayer Foundation, 12,000+ farmers, targets 100 more cold rooms by 2028. Fees are "deducted from the sale" of produce. Early price KES 1 per kg (2021). Had raised $1.1M by then | [Enviu, 4 May 2026](https://enviu.org/sokofresh-secures-500k-from-uncdf-to-expand-cold-storage-for-farmers-in-kenya/), [WEF, Jun 2021](https://www.weforum.org/stories/2021/06/cold-storage-produce-farmers-kenya/), [AgFunderNews, date unconfirmed](https://agfundernews.com/sokofresh-offers-cold-storage-market-linkage-to-minimize-africas-post-harvest-losses) |
| ColdHubs (Nigeria) | NGN 200 (about $0.25) per 20 kg crate per day, 58 cold rooms across 28 states (2024). Earlier price NGN 100. No 2024 or 2025 funding found | [Refindustry, May 2024](https://refindustry.com/news/cold-chain/revolutionising-nigeria-s-agriculture-with-coldhubs-solutions), [How We Made It In Africa, about 2020](https://www.howwemadeitinafrica.com/pay-as-you-go-cold-rooms-businessman-wants-to-expand-beyond-nigeria/145059/) |
| InspiraFarms | $1.09M raised (Jan 2024), €5M from InfraCo Africa in 2023 for cooling as a service | [Techpoint, 30 Jan 2024](https://techpoint.africa/2024/01/30/inspirafarms-funding-energy-cold-storage-africa/) |
| SunCulture solar irrigation | Pump KES 64,999 cash or KES 4,900 a month. 60,000+ customers, about 70% pay as you go. $10M securitisation of PAYGo receivables (Sep 2026). $4M BII loan to prefinance carbon credits (Dec 2024). CB Insights lists $77.6M total | [SunCulture, undated](https://sunculture.io/), [fundsforNGOs, 30 Jan 2026](https://news.fundsforngos.org/2026/01/30/solar-irrigation-in-kenya-transforming-smallholder-farming-and-rural-livelihoods/), [LaunchBase Africa, 24 Sep 2026](https://launchbaseafrica.com/2026/09/24/sunculture-closes-10m-securitisation-deal-as-african-climate-tech-turns-to-capital-markets/), [BII, Dec 2024](https://www.bii.co.uk/en/our-impact/investment/sunculture-kenya-ltd-investment-02/), [CB Insights](https://www.cbinsights.com/company/sunculture/financials) |
| Hello Tractor | 700+ tractors and 1,100 booking agents in Kenya, 360,000 farmers reached. Agents earn 5 to 10% per booking. Owners prepay KES 2,000 per hectare (NGN 7,000 in Nigeria). $7.56M raised per CB Insights, $3M in Dec 2023. Heifer committed $4.5M for tractor financing | [UNSGSA, date unconfirmed](https://unsgsa.org/stories/hello-tractor-revolutionizing-farming-and-fueling-economic-empowerment-through-digital-financing-smallholders-kenya), [Hello Tractor help, current](https://beta.hellotractor.com/help/), [Hello Tractor, current](https://hellotractor.com/?p=230502), [CB Insights](https://www.cbinsights.com/company/hello-tractor/financials), [Tribune, date unconfirmed](https://tribuneonlineng.com/heifer-international-announces-3-5m-additional-investment-for-tractor-financing-in-africa) |
| Tractor hire prices | Kitui county KES 1,000 per acre, about KES 2,500 with fuel (Aug 2024). Private operators in Siaya KES 3,500 to 4,500 | [The Star, 9 Aug 2024](https://www.the-star.co.ke/counties/2024-08-09-kitui-farmers-to-pay-sh2500-per-acre-for-county-tractors), [Spherical Insights, date unconfirmed](https://www.sphericalinsights.com/blogs/agricultural-machinery-in-kenya-can-affordable-equipment-improve-smallholder-productivity-expert-view-by-spherical-insights) |
| Posho mills | Only an illustrative "ksh 10 per kg" from a blog (May 2023). Machines KES 45,000 to 250,000. Agsol says 600+ solar mills in 10 countries with paybacks under two years, PAYG only planned in 2022. No digitally metered posho mills found | [Blog, May 2023](https://oleagronomyleaningcenter.blogspot.com/2023/05/how-profitable-is-maize-milling.html), [Beyond Forest, Nov 2025](https://www.beyondforest.org/post/combined-posho-mill-prices-in-kenya), [KBA case study, May 2022](https://sfi.kba.co.ke/uploads/case-studies/pdf/2022_05_05%20-%20Agsol%20Case%20Study.pdf) |

### 3.2 Payment pain

| Fact | Source |
|---|---|
| GOGLA. "40% of customers in Kenya and Uganda struggling to pay" for PAYGo solar. Struggle doubles after 4 to 6 months, over 50% cite climate shocks, about a third do not know their remaining balance | [GOGLA, 8 May 2025](https://gogla.org/reports/keeping-the-lights-on/) |
| Median PAYGo collection rate 68% in H2 2023, flat since 2020. Kenya PAYGo portfolio $207M | [GOGLA, date unconfirmed](https://gogla.org/blog/paygo-perform-are-leading-companies-improving-their-performance/) |
| Angaza collects through 60+ mobile money providers including M-Pesa and integrates device locking | [MWC Kigali exhibitor page, date unconfirmed](https://www.mwckigali.com/exhibitors/33438-angaza) |
| Platform risk. Safaricom cutting PrivPay's API access killed that fintech | [TechCabal, 13 Aug 2024](https://techcabal.com/2024/08/13/privpay-shutdown-compliance-safaricom/) |

### 3.3 Regulation and who pays

No specific constraint beyond VASP licensing for any stablecoin leg. Who pays is B2C (farmer) for services, but the business already finances assets B2B (securitisation, carbon credits, DFI loans).

### 3.4 Honest assessment

**Against.**
1. PAYG solar already works through M-Pesa plus token unlock across a $207M Kenyan portfolio. The bottleneck is ability to pay (40% struggling, climate shocks), not payment granularity or fees.
2. SokoFresh deducts storage fees from the sale, so the farmer never makes a separate payment. A per crate per hour channel adds work for a cost already netted out.
3. Usage is coarse. A farmer pays a few times a season (KES 2,500 per acre, NGN 200 per crate per day). M-Pesa fees on these amounts are small and channel opening overhead is larger than any saving.
4. Farmers hold KES on M-Pesa, not RUSD, so an M-Pesa on and off ramp is needed anyway.

**For.** The only plausible Fiber niche is machine to machine metering, where an IoT pump, mill or cold room pays an asset financier per kWh or per kg in real time, or where a financier streams usage rights while repayments stream back. No evidence anyone is asking for this today.

**Verdict.** Low. Empty on Fiber, emotionally strong, but Fiber is a solution looking for a problem here. Hardware dependency also makes a two week demo hard.

---

## 4. Candidate 4. Health. Community Health Promoter stipends and teleconsults

### 4.1 Market and pain

| Fact | Source |
|---|---|
| About 107,000 CHPs on eCHIS have registered 8.57M households | [AMPATH, 24 Apr 2025](https://www.ampathkenya.org/news-blog-feed/2025/4/24/ampath-assists-in-primary-health-care-network-strengthening) |
| KSh 3B released for the national stipend programme in Feb 2024. Stipend is KSh 5,000 a month split 50/50 between national and county government | [Amref, Feb 2024](https://newsroom.amref.org/blog/2024/02/the-government-of-kenya-releases-ksh-3-billion-for-community-health-promoters-stipend/), [Deputy President speech, May 2024](https://deputypresident.go.ke/sites/default/files/2024-05/Community%20Health%20Stipends%20Speech%20Formatted.pdf) |
| Paid by mobile money after verification by both levels of government and an activity check "based on electronic gadgets" (snippet). The Health PS asked KCB and Safaricom to waive fees. No evidence that eCHIS data triggers payment automatically | [The Standard, 2024](https://www.standardmedia.co.ke/health/health-science/article/2001510856/state-boosts-chps-work-with-stipends-gadgets-and-training) |
| CHPs worked over Christmas with two months unpaid | [The Standard, Dec 2024](https://www.standardmedia.co.ke/health/health-science/article/2001508788/health-promoters-overlook-christmas-rest-with-two-month-salary-delay) |
| Taita Taveta CHPs say the county "owes them a 13-month stipend" (headline says 1,400 protested, body says dozens) | [The Standard, 21 May 2025](https://www.standardmedia.co.ke/coast/article/2001519721/over-1400-chps-protest-over-13-month-stipend-delay) |
| President on counties that had not paid. "What a shame!" | [The Star, 4 Sep 2025](https://www.the-star.co.ke/news/2025-09-04-ruto-slams-counties-over-unpaid-health-promoters) |
| Arrears ordered cleared and SHA cover promised at Sh330 per CHP from each government level (Dec 2025). A month later Nation reported no change (snippet) | [Eastleigh Voice, 10 Dec 2025](https://eastleighvoice.co.ke/community%20health%20workers%20bill/253197/107-000-community-health-promoters-to-get-sha-insurance-prompt-stipends-under-new-government-plan), [Nation, about Jan 2026](https://nation.africa/kenya/health/state-to-roll-out-premium-health-cover-for-107-000-community-health-promoters-5346246) |
| Kajiado CHPs report "unpaid stipends dating back to 2023" | [The Standard, 22 May 2026](https://www.standardmedia.co.ke/health-science/article/2001548454/kajiado-community-health-promoters-decry-months-of-unpaid-stipends) |
| USAID freeze. About 41,500 health workers (18% of the workforce) were US funded. Estimates of CHW layoffs range from 24,577 (secondary) to a civil society claim of 35,000 jobs lost | [PHR, Jul 2025](https://phr.org/wp-content/uploads/2025/07/PHR-Research-Brief-Aid-Cuts-Kenya-2025.pdf), [CHW Central, 2025](https://chwcentral.org/the-looming-crisis-in-community-health-the-impact-of-the-us-foreign-aid-freeze-on-community-health-worker-programs/), [Citizen Digital, Feb 2025](https://citizen.digital/article/35000-workers-lost-jobs-72000-hiv-patients-affected-after-usaid-funding-freeze-civil-societies-n357560) |

### 4.2 Results based pay and teleconsults

| Fact | Source |
|---|---|
| Amref proposed paying CHWs automatically through M-Pesa from M-Jali activity data for about 6,000 CHWs, M-Pesa link "not yet tested". No results found | [MIT Solve, updated 9 Aug 2022](https://solve.mit.edu/solutions/63799) |
| Living Goods ties its Vihiga eCHIS rollout (1,440 CHWs) to future performance incentives | [Living Goods, undated](https://livinggoods.org/?p=7773) |
| Lwala's professionalised CHW clients were 15% more likely to be fully immunised | [PMC, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10173767) |
| Review warns incentives can make CHWs neglect unpaid tasks | [PMC, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8542270) |
| GFF financing in Kenya ties county allocations to a results framework, money goes to counties not workers | [GFF Kenya case study, 2022](https://res.cloudinary.com/dhu2eru5b/images/v1652965883/websites/pai2020/GFF-Hub_Kenya-Case-Study_Final_304748db42/GFF-Hub_Kenya-Case-Study_Final_304748db42.pdf) |
| Penda Health telemedicine "Consult at Ksh. 249", FAQ says pay 195 KSH to an M-Pesa till. Flat fee | [Penda Health, undated](https://pendahealth.squarespace.com/telemedicine) |
| AAR Sh400, Murang'a County Sh100, Mater Hospital Sh8,600 and up. Draft rules propose a Sh250,000 telemedicine certification | [Business Daily, 25 Nov 2024](https://www.businessdailyafrica.com/bd/corporate/health/state-raids-telemedicine-with-sh250-000-licence-4835948) |
| Zuri Health consults from KES 500 (snippet) | [TechCabal, 14 Apr 2026](https://techcabal.com/2026/04/14/zuri-health-expands-nairobi-fleet-to-three-buses/) |
| No Kenyan provider charging per minute was found | none |

### 4.3 Regulation

Primary Health Care Act 2023 (No. 13) covers CHP recruitment and community health units, no stipend amount confirmed in the Act ([Kenya Law, 24 Nov 2023](https://new.kenyalaw.org/akn/ke/act/2023/13/eng@2023-11-24)). Digital Health Act 2023 (No. 15) covers telemedicine standards and health data ([Kenya Law, 24 Nov 2023](https://new.kenyalaw.org/akn/ke/act/2023/15/eng@2023-11-24)). The payer is government (B2G), which means public procurement, Treasury approval and KES only.

### 4.4 Honest assessment

1. The failure is fiscal. Counties lack the money (13 months owed in Taita Taveta, arrears since 2023 in Kajiado). M-Pesa already delivers in seconds once funds are released.
2. A channel needs a prefunded counterparty, which is exactly what counties fail to be. The Treasury will not hold RUSD.
3. Teleconsults are KSh 195 to 500 flat via an M-Pesa till. One STK push beats a per minute channel on cost and clarity.
4. Per activity pay creates a verification (oracle) problem and gaming risk, which channels do not solve.

**Verdict.** Lowest. Strong pain, wrong tool, wrong buyer. Only a donor funded results based payment pilot (NGO prefunds, pays CHWs per verified visit) would make sense, and that is an L1 or ledger job, not a channel job.

---

## 5. Candidate 5. Digital chama and arisan

### 5.1 Market size

| Fact | Source |
|---|---|
| 19.7% of Kenyans saved in chamas in 2024, against 35.9% using mobile money (FinAccess 2024) | [The Star, 19 Mar 2025](https://www.the-star.co.ke/news/infographics/2025-03-19-how-kenyans-saved-their-money-in-2024), primary [CBK FinAccess 2024, Dec 2024](https://www.centralbank.go.ke/wp-content/uploads/2024/12/2024-FINACCESS-HOUSEHOLD-SURVEY-MAIN-REPORT.pdf) |
| Chamas hold "over Sh300 billion" (Ministry of Co-operatives via People Daily, snippet). Nation calls chama economy figures "scanty". The often repeated "300,000 chamas" is unsourced and old | [People Daily, Jul 2025](https://peopledaily.digital/insights/how-chamas-are-quietly-powering-kenyas-economy), [Nation, undated](https://nation.africa/kenya/news/gender/empowerment-deterred-when-chamas-become-vulnerable-4710602) |
| SACCOs for comparison. Sh1.076T assets, 7.39M members (SASRA, Dec 2024, snippet) | [The Star, 31 Mar 2026](https://the-star.co.ke/business/2026-03-31-saccos-anchor-kenyas-savings-culture-amid-economic-strain) |
| Indonesia. No national arisan prevalence figure found. A Jakarta area sample of 112 households found 44.6% used arisan (not representative) | [NTU working paper, 2020](https://ntu.edu.sg/docs/librariesprovider57/working-papers/202001.pdf), [Economia, 2024/25](https://jurnal.uny.ac.id/index.php/economia/article/view/72707) |
| BRImo had 45.9M users in 2025, no arisan feature found | [CNBC Indonesia, 4 Feb 2026](https://www.cnbcindonesia.com/tech/20260204150119-37-708168/pengguna-capai-459-juta-transaksi-brimo-tembus-rp7057-t-di-2025) |

### 5.2 Pain and failure modes

| Fact | Source |
|---|---|
| Treasurer fraud after cash was "paid directly to the treasurer" | [Nairobi News, undated](https://nairobinews.nation.africa/woman-in-court-for-defrauding-chama-members/) |
| Missing funds in a WhatsApp funeral group | [The Standard, 2026](https://www.standardmedia.co.ke/business/amp/coast/article/2001543270/luo-professionals-whatsapp-admins-in-trouble-over-missing-funeral-funds) |
| Kenyan slum ROSCAs are not sustainable without outside sanctions, even when defaulters are banned | [FinDev Gateway, Mar 2003](https://findevgateway.org/paper/2003/03/sustainability-and-organizational-design-informal-groups-some-evidence-kenyan-roscas) |
| Threat of exclusion deters default, incentive to default is highest for early recipients | [PMC, 2018](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6114866/) |
| OJK warned in May 2025 that illegal online arisan target housewives and young people (snippet) | [Bisnis, 31 May 2025](https://finansial.bisnis.com/read/20250531/90/1881332/ojk-minta-masyarakat-waspadai-arisan-online-ilegal-sasar-ibu-rumah-tangga-kaum-muda) |
| Influencer run arisan in Jakarta, 130 victims, nearly Rp30B claimed | [Kompas, 25 Mar 2025](https://megapolitan.kompas.com/read/2025/03/25/11583951/korban-penipuan-arisan-bodong-selebgram-capai-130-orang-total-kerugian-rp) |
| Malang, about 350 victims, Rp6B lost | [Metro TV, Aug 2025](https://www.metrotvnews.com/read/koGCdPOg-350-warga-malang-jadi-korban-arisan-online-kerugian-capai-rp6-miliar) |
| Bangkalan, 80 victims, Rp6B lost | [Journal Arta, 12 Jul 2026](https://journalarta.com/news/2026/07/12/80-orang-tertipu-arisan-online-di-bangkalan-kerugian-capai-rp6-miliar/) |
| Satgas PASTI puts illegal investment losses 2017 to Q3 2025 at Rp142.22T. IASC reported scam losses Rp7.8T. Arisan not broken out | [Infobank, late 2025](https://infobanknews.com/investasi-ilegal-rugikan-masyarakat-rp142-triliun-ojk-ungkap-datanya/), [Bisnis, 15 Nov 2025](https://finansial.bisnis.com/read/20251115/90/1929050/ojk-total-kerugian-akibat-penipuan-di-sektor-keuangan-tembus-rp78-triliun) |

### 5.3 Competitors

| Product | Facts | Source |
|---|---|---|
| M-PESA Chama Account (Safaricom) | Holds up to KSh 100M, no fee for the chama, members pay to contribute, set up in 48 hours via a Safaricom shop (snippet). No launch date or adoption numbers found | [Safaricom FAQ, undated](https://safaricom.co.ke/media-center-landing/frequently-asked-questions/m-pesa-chama-account) |
| KCB Mobi Chama | Exists, no numbers | [KCB, undated](https://ke.kcbgroup.com/products/kcb-mobi-chama) |
| Chamasoft | Bookkeeping plus e-wallet to M-Pesa, no 2024 to 2026 funding or user data | [MIT Solve, undated](https://solve.mit.edu/solutions/85265) |
| Hustler Fund | Sh83B disbursed, Sh71B repaid, CEO says 15% default (down from 78% in 2024). KHRC put default at 68.3% | [The Star, 6 Mar 2026](https://www.the-star.co.ke/business/2026-03-06-hustler-fund-default-rate-drops-to-15-on-recovery-drive), [KHRC, Aug 2025](https://khrc.or.ke/wp-content/uploads/2025/08/FAILING-THE-HUSTLERS-3-5.pdf) |
| WeTrust (blockchain ROSCA) | Trusted Lending Circles on Ethereum with a token sale (Mar 2017), later pivoted to Spring fundraising. No adoption figures | [Coinspeaker, 16 Mar 2017](https://www.coinspeaker.com/wetrust-launches-trusted-lending-circles-rosca-platform-attracts-participants-trustcoin-crowdsale) |
| Clixpesa (Celo chama) | Smart contract releases funds after three approvals (Oct 2022), no later traction found | [CoinDesk, 14 Oct 2022](https://hotfix.coindesk.com/layer2/2022/10/14/clixpesa-is-bringing-traditional-kenyan-investing-techniques-to-web3) |
| Haraka (Uganda) | Savings circles over WhatsApp, Mento and Kotani credit pilot called a "success" without numbers | [Haraka, 2024](https://medium.com/@haraka_xyz/powering-whatsapp-for-savings-a-glimpse-into-community-savings-dynamics-in-uganda-55676d72d0e7) |

### 5.4 Regulation

The Cooperatives Bill 2024 covers co-operatives, not informal chamas, assent expected mid 2026 (snippet) ([The Standard, Jul 2026](https://www.standardmedia.co.ke/business/article/2001552020/state-fast-tracking-cooperatives-bill-to-modernise-sector)). No chama registration law found. Arisan is not an OJK licensed product, and holding member funds in RUSD raises OJK crypto asset questions.

### 5.5 Honest assessment

1. The core ROSCA risk is that early recipients stop paying. A contract or channel cannot force a future payment. Only collateral or social sanction can.
2. Treasurer theft is already addressed by multi signatory bank accounts and the M-PESA Chama Account.
3. Contributions are weekly or monthly. Fiber's advantage (many tiny payments) is absent. `E-market-research.md` already scored this 2 out of 5 on Fiber fit.
4. A new crypto arisan looks exactly like the "arisan online" pattern OJK warns about.
5. Distribution belongs to Safaricom, banks and BRImo's 45.9M users.

**Verdict.** Low. Empty on Fiber for a reason.

---

## 6. Comparison table

Scores 1 (weak) to 5 (strong). "Fiber beats ledger" asks whether a channel does something a database plus M-Pesa cannot. "Legal" is 5 for low risk.

| Candidate | Pain evidence | Market and funded comps | Fiber beats ledger | Legal | Two week demo | VC fit (BRI, MDI) | Fiber vertical empty? | Total |
|---|---|---|---|---|---|---|---|---|
| 2. Cross border hourly contractors | 3 | 4 | 5 | 4 | 5 | 3 | No (escrow adjacent) | 24 |
| 1. Prefunded shift wages | 5 | 5 | 3 | 2 | 4 | 4 | Yes | 23 |
| 3. Agriculture pay per use | 3 | 3 | 2 | 4 | 2 | 3 | Yes | 17 |
| 5. Chama or arisan | 3 | 3 | 1 | 3 | 4 | 3 | Yes | 17 |
| 4. CHP stipends and teleconsult | 4 | 2 | 1 | 2 | 3 | 2 | Yes | 14 |

---

## 7. Recommendation

**Build one engine, "prefunded pay you can claim yourself", and lead with one wedge.**

The same Fiber mechanism serves candidates 1 and 2. A payer locks funds in a channel at the start of a session or shift, the worker's balance updates every minute as a signed state, and the worker can close and claim at any time, including if the payer vanishes. What changes between wedges is the off ramp and the legal wrapper.

- **Lead with cross border hourly contractors if the priority is the judges.** It uses three channel properties at once (high frequency, cross border stablecoin, unilateral claim), it avoids the Employment Act legal tender rule, and the demo moment ("client disappears at minute 47, worker still has 47 minutes of pay") is a real Fiber property rather than an animation. Differentiate hard from Serio and milestone escrow by being time metered.
- **Lead with shift wages if the priority is the Indonesian VCs and the empty vertical.** Pitch it as a wage guarantee for staffing agencies and event or hospitality operators, with KES or IDR payout through a licensed partner, and say plainly that per minute accrual is the proof, not the product.
- **Either way, do not pitch per minute streaming as the value.** The evidence (Sablier's shutdown, Superfluid's falling TVL, CFPB withdrawal frequency, Upwork's weekly hourly billing) says nobody buys granularity. They buy not being stiffed, not waiting, and not losing 3% to 20% in fees.

**Things to verify before the deck.**
- Official Safaricom B2C bulk tariff (only a third party table was found).
- KNBS count of casual workers and BPS "Keadaan Pekerja" casual worker figures.
- Whether paying prefunded, already earned wages counts as credit under Kenya's Non Deposit Taking Credit Providers Regulations 2026 (legal advice).
- Kenya specific freelancer non payment data (run a quick survey in the team's own network during the hackathon week, it doubles as user research evidence).
- Whether PP 49/2025 changed Indonesia's late wage fines.
