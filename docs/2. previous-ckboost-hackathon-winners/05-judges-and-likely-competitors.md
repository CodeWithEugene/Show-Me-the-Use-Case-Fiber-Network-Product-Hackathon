# Judges and likely competitors

Who has judged Catalyst hackathons, what each person seems to value, and which builders we are likely to compete against in December. Source is `docs/_research/notes/C-2026-catalyst-hackathons.md` sections 5.3 and 6.

## The judges so far

| Handle | Who they are | What they seem to value |
|---|---|---|
| chenyukang | Yukang Chen, Fiber core developer at Cryptape, about 1,390 commits to Fiber. Wrote the official Fiber Chat demo. Judged all three panels so far | Correct Fiber usage, reliability, real network behaviour. Builders credit him with detailed feedback |
| quake | Quake Wang, Fiber lead and CKB core developer, about 945 Fiber commits. Wrote the official game and escrow demos | Payment reliability and recovery (pending, failed, restarts, refunds), the new Fiber LSP, being open about custodial risk |
| Hanssen | Leads CKBA DevRel, created and maintains CCC (the CKB JavaScript SDK), sits on the Spark grant committee | Reducing trust in operators by using CKB scripts, clear security boundaries, maintainability, whether builders keep going |
| RetricSu | CKB DevRel engineer, author of OffCKB, the CKB AI MCP server, fiber-pay and the hackathon docs. Judged all three panels | Infrastructure shown through an app people understand straight away. He advised FiberNuts to build a cash wallet experience before perfecting components |
| zhangsoledad | CKB core node developer, about 1,430 commits to the CKB node | Probably correctness of chain interaction. No public comments found |
| xjd | Jiandong Xu, Cryptape engineer working on ckb-std and molecule | Probably on chain script correctness. No public comments found |

December judges have not been named. Expect the DevRel pair (Hanssen, RetricSu) and the Fiber leads (chenyukang, quake). BlockDev advisors may influence the market viability view, but nothing says they score.

How to read this panel. These are protocol engineers who will open the code and run the demo. They are not product marketers. A product pitch will only land if the Fiber engineering underneath is correct and visible. At the same time, the rubric now gives about half the weight to product and market, which these engineers will score from our written answers, so the market section must be concrete and evidence based rather than generic.

No complaints about judging fairness were found in any forum search. Teams that missed out described the written feedback as fair.

## Builders likely to compete in December

| Builder | Track record | What they might build | Threat level |
|---|---|---|---|
| Ajay (Ajayfrizzy) | March winner (PactAgent), now runs Klaveroq, a freelance marketplace in beta | Consumer marketplace or escrow with Fiber payouts. The strongest product UX in the field | High. The new project rule limits reuse of Klaveroq |
| Drey (Enoch208) | July overall winner (Clasp). Replied to the December announcement | A consumer app on Clasp sessions (agent spending, tipping, subscriptions). Very fast with agentic workflows | High |
| ChrisMG (officialcmg) | July Category 1 second (KeyWay), still pushing commits on 4 December | An email onboarded consumer payments app on KeyWay | High on UX |
| truthixify (Wasiu Ajao) | July Category 2 winner, $7,000 DAO grant for Vellum | A product using Vellum reputation plus Fiber | Medium |
| Code3ks | July Category 3 winner (FiberNuts) and its Community Market app | Event or market payments with Cashu over Fiber | Medium, repurposing risk |
| Keith (Chen Yu, Magickbase) | March third (1-Tok) | Marketplace or agent commerce | Medium |
| RobaireTH | March second (NERVE), July shortlist | Agent economy or reputation product | Medium |
| tianlitao | March fifth, July highly commended | Game or wallet style consumer app | Medium |
| toastmanAu (Phill) | March fourth (FiberQuest) | Gaming or tournament product | Medium |
| Ticoworld (Timothy Orichi) | March highly commended, FiberLatch DAO grant, QuotaCell | Delegated spending or team treasury | Medium |
| ArthurZhang team (a19q3) | July Category 3 third, already a team of three | Metered service or paid API product. Best Team contender | Medium |
| steven3002 team (Dapps over Apps) | July Category 1 third | Permissioned payments product. Best Team contender | Medium |
| duongja | Dular, a mobile money pilot on Fiber with 30 real users in Kenya | A new mobile money or merchant product. Strong on market evidence | High if the product is Kenya focused |
| KirimLah team (unknown) | Filed fiber issue 1826 on 4 December while building a remittance app | Indonesian remittance on RUSD | Medium, and it shows remittance is already taken |

## What this means for us

1. The strongest rivals are fast, AI assisted builders with proven Fiber experience. We will not out-ship them on infrastructure depth. We can beat them on a sharper audience, real user evidence and product polish.
2. Kenya already has a Fiber mobile money pilot (Dular). A Kenyan product must be clearly different from mobile money, or must build on lessons Dular published (reliability and offline receivers were its hardest problems, https://talk.nervos.org/t/dular-what-mobile-money-users-taught-us-building-on-fiber/10717).
3. Remittance has at least one competing team already.
4. Teams of three or more are rare in this field, so Best Team is winnable for a real team with clear roles.
