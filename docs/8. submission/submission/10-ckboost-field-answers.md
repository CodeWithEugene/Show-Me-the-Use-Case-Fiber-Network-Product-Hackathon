# CKBoost field answers (paste ready)

Plain text answers for each expected CKBoost field, written so they read well when exported to a spreadsheet. Update the field names once the submission quest is published (expected around 11 December). Replace every {TO FILL}.

---

**Project name**

Dakika

---

**Team name and members**

{TO FILL team name}. {Name, role}. {Name, role}. {Name, role}. {Name, role}.

---

**Project overview (what it does and who it is for)**

Dakika lets independent tutors in Kenya get paid by the minute, live, by students anywhere in the world. A tutor shares a room link. While tutor and student are both in the session, the student pays the tutor once a minute over Fiber Network through our hub. Tutors keep 100 percent of their rate (students pay a 2.5 percent fee on top) instead of the 67 to 82 percent Preply leaves after commission, get paid during the lesson instead of days later, and can never be owed more than one minute. Bookings take a 10 minute deposit held in a Fiber hold invoice, so no-shows are fair for both sides.

---

**What problem does it solve?**

Kenyan tutors who teach students abroad lose 18 to 33 percent of each lesson to platforms (Preply keeps 100 percent of every trial lesson), wait 5 to 14 days to be paid, and lose another 3 percent or more getting money onto M-Pesa. When they teach students directly to avoid fees, they carry all the risk of late payment, non payment and no-shows. Students, in turn, prepay packages and pay full hours for calls that drop. Every current option is either prepaid or pay later. Dakika makes the lesson and its payment happen at the same time.

---

**Target audience and market research**

Beachhead. Independent online tutors in Kenya with direct students abroad, and the students or parents who pay them. Online tutoring is an $8B to $12B market worldwide. Kenya claims over 300,000 digital jobs created in 2025 and press estimates say over 1.5 million Kenyans earn in foreign currency online. A Stripe survey summary reports that 68 percent of Sub Saharan independent workers would accept stablecoin payouts. Our own research. {TO FILL interviews, survey, ranked pains, quotes}.

---

**Product market fit evidence**

{TO FILL. Interview findings, pilot usage (tutors, sessions, minutes, success rate), intent to continue, best quotes.} Price gap. On a $15 lesson a tutor receives $15.00 on Dakika (the student pays $15.38 including the fee) against $10.05 to $12.30 on Preply depending on commission tier, and is paid during the lesson.

---

**User acquisition strategy**

Founder led recruiting from our interviews and pilot, Kenyan online teaching communities on Facebook, WhatsApp, TikTok and YouTube, university networks, and the CKB Off-Chain Nairobi community. Founding tutors pay no fees for three months. Every tutor brings their own students, so growth is built in. Next, referral credits and partnerships with tutoring agencies and language schools.

---

**System design (important user and developer flows)**

Tutor signs up with email, sets a rate, and gets a hosted Fiber node with an inbound channel from our hub. Student signs up, tops up (simulated on testnet) and gets a channel to the hub. In a session, our engine runs once a minute while both are present. The tutor node creates an invoice, our gateway checks payee, amount and cap, the student node pays it through the hub, and the tutor node confirms it paid before the counters and receipt update. Disconnects pause within 15 seconds. Failed payments retry, then pause with a plain reason. Bookings use a hold invoice deposit, settled to the tutor on a student no-show or once both have stayed 10 minutes (covering those minutes), and released on a tutor no-show or an earlier end. Dakika's 2.5 percent fee is the hub's routing fee.

---

**Setup environment (local environment and stack)**

Node 26.14.0, pnpm 12, Docker. fnn 0.10.1 Docker images for all Fiber nodes. fiber-forge for a local CKB plus Fiber network in development. Next.js web app, Node and TypeScript API with WebSockets, Postgres. Hosted on Vercel Pro at dakika.codewitheugene.top and a VPS with Docker Compose behind a Cloudflare Tunnel at api.dakika.codewitheugene.top. Full steps in the README.

---

**CKB and Fiber tooling used**

Fiber node fnn 0.10.1 and its JSON-RPC (new_invoice, hold invoices with payment_hash, settle_invoice, cancel_invoice, send_payment with dry_run and fee limits, get_invoice, get_payment, open_channel with tlc_fee_proportional_millionths, connect_peer, list_channels). CKB testnet. CCC for treasury transfers. fiber-forge and Fiber Test Lab for local testing. {CKB KeyWay if chosen.}

---

**Current functionality (in detail)**

Email sign in. Tutor profile with rate and room and booking links. Automatic hosted Fiber nodes and tutor inbound liquidity. Simulated top up that opens a real student channel. Live sessions with per minute Fiber payments, live counters, receipt lines with payment references, spending cap with warning and extension, presence based pause and resume, plain language retries and failure pauses. Bookings with hold invoice deposits and automatic no-show resolution. Receipts reconciled with node records. Simulated M-Pesa withdrawal. Balances in USD and KES. Health endpoint and operator page. Demo mode for judges.

---

**What is mocked or simulated**

Card, bank and M-Pesa top ups and withdrawals are simulated on testnet and labelled in the app. USD and KES prices use a fixed demo exchange rate. In this build we host users' Fiber node keys (custodial on testnet), and production moves keys to the user's device. {RUSD and video call status.} All payments, deposits and receipts are real Fiber testnet payments.

---

**Future functionality, roadmap and go to market**

Pilot with 50 tutors in Q1 2027 with licensed on and off ramps, RUSD settlement and M-Pesa withdrawal. Mainnet in Q2 2027 with non custodial nodes using the official Fiber hosted LSP. Then all paid live time (coaching, consulting, interpretation, remote hourly work), Dakika for Teams for agencies, and later prefunded shift pay and Indonesian corridors with rupiah payout. Funding path through Spark, the Community Fund DAO and the advisors' session.

---

**Repository link**

{TO FILL}

---

**Video link**

{TO FILL}

---

**Hosted demo link**

{TO FILL}. Judge guide on the demo status page. Stays live through February 2027.

---

**AI allowance claim**

{TO FILL tool and amount, at most $20, with receipt.}
