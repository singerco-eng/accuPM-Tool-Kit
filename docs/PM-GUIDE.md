# PM Guide

For PMs using the toolkit for the first time — including PMs who have never worked with an AI
agent before. Assumes the tool is installed and your first session was walked through with the
owner. Keep this open in a tab for your first few weeks; you will not need it after that.

## What this tool is

You talk to Claude; the app shows what you built together. That's the whole model.

Claude is the interface — you ask questions, hand over material, and push back on answers, all
in plain English in the terminal. The app (the browser tab) is the viewer: it shows the data
tables, queries, documents, and decks that your conversations produce. Everything lives as
ordinary files on disk in your project folder, so nothing is trapped inside either the chat or
the app. You never need to learn the file layout — Claude manages it — but it's yours to look
at any time.

You do not need to know SQL, prompt tricks, or any AI vocabulary. If you can brief a smart
colleague, you can use this tool.

## The six-stage loop

Every investigation moves through the same six stages. You don't have to memorize them — if
you ever lose your place, type `/guide` and Claude will tell you where you are and what to do
next. But knowing the shape helps you know what "done" looks like.

### 1. Intake — get your material in

Hand Claude whatever you have. It files everything and tells you what it filed.

- "I just got back from a customer call, here are my notes." (then paste them)
- "There's a Zoom recording from yesterday's StoneGrove call — can you pull the transcript?"
- "I exported our UserVoice feedback for appointments, the file is on my desktop."

### 2. Frame — decide the exact question

Turn a fuzzy topic into a question sharp enough to answer. This stage is conversation, not
data work — expect Claude to push back and ask what you actually want to know.

- "Here's what I'm trying to find out: are companies that use appointments retaining better?
  Help me turn that into an analysis plan."
- "I have three possible questions here — help me figure out which one matters most."

### 3. Analyze — ask the data

Claude writes and runs the queries; you steer and challenge. You will see the results appear
in the app's workbench.

- "What does our data say about how many companies actually use appointments each week?"
- "That number looks too high — how did you calculate it?"
- "Break that down by company size."

### 4. Synthesize — turn results into findings

Numbers become claims you'd stand behind in a meeting. Every soft number keeps its caveat.

- "Write up what we've found so far. Be honest about what's solid and what's directional."
- "Which of these findings would you bet on, and which need more digging?"

### 5. Present — make the deck

Claude builds brand-styled decks from your findings. Revise by talking, not by dragging boxes.
Before building, Claude will ask who the deck is for and what it should accomplish — answer
specifically ("VP review, get sign-off on the rollout" beats "leadership"). After you present
it, tell Claude how it went — what landed, what got cut or questioned — that feedback is saved
with the deck and improves the next one.

- "Make this into a deck for the exec review — short, findings-first."
- "Slide 3 buries the lede. Lead with the retention number."

### 6. Check-in — save your place

Before you stop, type `/checkin`. Claude writes a handoff so your next session (or a
colleague's) picks up exactly where you left off, and asks you four quick questions about how
the session went. Never skip it — a session without a check-in is a session your future self
has to reconstruct.

## How to hand Claude material

Anything, any format, any stage. Paste text into the chat, name a file on your machine,
mention a Zoom call, drop an export — Claude files it: the raw version is kept untouched as
evidence, a short summary is written next to it, and both are registered so they're found in
every future session.

You can also just drop files into the project's Context tab in the app and walk away. At the
start of the next session (and at every check-in), Claude sweeps the folder, files anything
new, and tells you what it found. Nothing you drop gets lost or forgotten.

You never need to summarize material before handing it over. Handing over the messy raw thing
is the point — distilling it is Claude's job, and the raw copy is always kept.

## The golden habits

Five habits separate PMs who get real leverage from this tool from PMs who get plausible-
sounding slop.

- **Ask why.** Any time Claude gives you a number or a claim, "how did you get that?" is
  always a fair question, and the answer teaches you how the analysis actually works.
- **Challenge numbers.** If a figure feels off, say so. You know the business; Claude knows
  the tables. The good findings come from the argument between the two.
- **Trust that caveats mean something.** When a number is tagged "directional only," that is
  an honest signal, not boilerplate. Don't quote it as a hard fact, and don't ask Claude to
  strip the tag — it won't.
- **`/guide` whenever you're lost.** No cost, no judgment, any time. It reads your project
  and gives you one next step with an example prompt you can paste.
- **`/checkin` before you stop.** It saves your place and records your session. Ten minutes
  of check-in saves an hour of "wait, where were we?"

## Reading your evals (the Check-ins tab)

Every check-in records a small honest scorecard of the session. The Check-ins tab in the app
shows them over time. What the numbers mean:

- **sqlAttempts / sqlCorrections** — how many queries were tried and how many needed fixing.
  Corrections are normal; the ratio trending down means the project's data knowledge is
  compounding.
- **deckRevisions** — how many passes a deck took. High early, lower as the style rules and
  your taste get captured.
- **connectorFetches / connectorCacheHits** — how often external data was pulled fresh versus
  reused from disk. More cache hits means the project is getting cheaper to work in.
- **questionsAsked** — how often Claude had to stop and ask you something. Not a bad number —
  it usually means ambiguity got caught early instead of guessed at.
- **guideInvocations** — how often `/guide` was needed. Watch it fall as you find your feet.

At each check-in you'll also be asked the same four questions: was the session useful (1-5),
how confident are you that you could do this again without help (1-5), did anything need
rework, and how long would this have taken you the old way. They are never reworded, so your
answers are comparable across months. **Confidence-to-repeat is the one we care about most** —
this tool exists to teach you the process, not just to do it for you, and that number is how
you see yourself learning.

Answer honestly. A 2 that's true is worth more than a 4 that's polite — this record is for
you, not a performance review.

## What Claude will never do here

A short list, so you know where the rails are:

- **Create org structure without you asking.** Projects, features, and customer entities only
  come into existence because you (or the owner) asked for them — never because a company name
  showed up in a data pull.
- **Launder a directional number into a hard fact.** A soft metric keeps its caveat through
  every summary, finding, and slide. If a caveat disappeared, that's a bug — say so.
- **Silently lose your material.** Everything you hand over is filed and registered; raw
  copies are never edited.
- **Pretend to be sure.** When the data can't support an answer, the finding says so. "We
  can't tell from this data" is a legitimate result here, and sometimes the most useful one.
