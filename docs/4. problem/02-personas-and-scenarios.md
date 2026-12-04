# Personas and scenarios

These personas are illustrative composites built from the research. They are placeholders until real interviews replace them during the hackathon. Names are invented.

## Persona 1. Amina, IGCSE English tutor in Nairobi (primary user)

| Attribute | Detail |
|---|---|
| Age and setting | 27, lives in Kasarani, Nairobi. Teaches from home on a laptop with a home fibre connection and a mobile hotspot backup |
| Work | 20 to 25 hours a week of English and literature lessons for IGCSE students. Half on Preply, half with students who came through word of mouth |
| Students | Kenyan families in Dubai and Riyadh, a British family in Doha, an adult learner in Poland |
| Income | About $12 to $15 an hour on her direct students, less after Preply's commission on platform students |
| How she gets paid today | Preply for platform students. For direct students, a mix of PayPal (withdrawn to M-Pesa), WorldRemit from parents, and occasional bank transfers |
| Pain | Paid late by two families last term, one owes her for four lessons. A student missed three sessions without notice. PayPal once held $180 for three weeks. She hates sending "gentle reminder" messages |
| Goals | Earn a dependable $800 a month, stop chasing payments, spend her time teaching |
| Tech comfort | Confident with WhatsApp, Google Meet, Zoom, M-Pesa. Has never used crypto and does not want to learn "wallet words" |
| What would make her switch | Getting paid the same day, keeping most of the money, no more chasing |

**Quote we expect to hear (to verify in interviews).** "The teaching is the easy part. Getting paid is the job I never applied for."

## Persona 2. Brian, coding mentor in Kisumu (secondary user, expansion)

| Attribute | Detail |
|---|---|
| Age and setting | 31, software developer in Kisumu |
| Work | Mentors junior developers abroad in one hour calls, around 8 a week, plus contract work |
| How he gets paid | Upwork for contracts (fees and 5 day holds), direct mentees pay by Wise or PayPal |
| Pain | Mentees cancel last minute, sessions run over and he does not bill the extra 15 minutes, invoices for small sessions feel awkward |
| What he wants | Pay by the minute so overruns are fair, deposits for no-shows, no invoicing |

## Persona 3. Fatima, parent in Dubai (paying side)

| Attribute | Detail |
|---|---|
| Setting | Kenyan family living in Dubai, two children in an IGCSE school |
| Spend | About $300 a month on tutoring |
| How she pays today | Bank transfer to Kenya or WorldRemit, sometimes late because of fees and effort |
| Pain | Paying for a full hour when the call dropped after 30 minutes. Buying packages that her children do not finish. Fees on small transfers |
| What she wants | Pay only for time actually taught, see a clear receipt, top up once a month, stop transferring money every week |

## Persona 4. Tomasz, adult learner in Poland (paying side)

| Attribute | Detail |
|---|---|
| Setting | 35, learning Kiswahili before a work posting in Nairobi |
| How he pays today | Through italki, which takes its cut from his tutor |
| What he wants | To support his tutor directly, pay for 30 or 45 minute sessions without buying hour blocks, and be protected if the tutor does not show |

## Scenarios that define the product

### Scenario A. The student who vanishes

Amina teaches a 45 minute lesson. The family pays her at the end of the month, except this month the father lost his job and they stop replying. Amina has taught 4 lessons she will never be paid for.

**What Dakika changes.** Each minute is paid as it is taught. The most she could ever lose is the current minute.

### Scenario B. The no-show

A student books a Saturday 10 am lesson. Amina prepares, waits 20 minutes, and earns nothing.

**What Dakika changes.** The student paid a 10 minute deposit at booking. It is held, not taken. If the student does not show within the grace period, it is released to Amina. If Amina does not show, it returns to the student automatically.

### Scenario C. The dropped call

Fatima's daughter's lesson drops after 25 minutes because of a power cut in Nairobi. Under a prepaid hour, Fatima loses 35 minutes. Under a pay later arrangement, Amina has to negotiate.

**What Dakika changes.** Payments pause the moment either side disconnects. Fatima pays for 25 minutes. Neither side argues.

### Scenario D. The overrun

Brian's mentoring call runs 20 minutes over. He does not feel comfortable sending a second invoice.

**What Dakika changes.** The meter keeps running within the student's cap and asks before going past it. Overruns are billed fairly and automatically.

### Scenario E. The platform cut

Amina's first lesson with each new Preply student pays her nothing, and later lessons lose a third.

**What Dakika changes.** For students she already teaches directly, Amina keeps 100 percent of her rate (her student pays a 2.5 percent fee on top) and is paid during the lesson.

### Scenario F. The frozen payout

PayPal holds Amina's $180 for review.

**What Dakika changes.** Money settles in her balance during the lesson and cannot be reversed by the payer. Cash out goes to M-Pesa through a licensed partner (mocked in the hackathon build).
