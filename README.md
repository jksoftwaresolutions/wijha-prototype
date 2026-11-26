# Wijha (وِجهة): career guidance platform prototype

An interactive prototype of a career guidance platform. A beneficiary builds a profile and takes an assessment, a counselor reads the result and writes recommendations and a career plan, and an admin manages the assessments. All three roles work on one shared set of data, so a change made in one role shows up in the others.

The interface is Arabic first (right to left) with a full English version.

Live demo: https://jksoftwaresolutions.github.io/wijha-prototype/

It runs entirely in the browser. There is no backend, no sign-up and no API key; each visitor gets their own copy of the sample data, stored in their browser.

> This is a demonstration build. The questions, scoring formulas and career table are illustrative. They are not validated psychological or vocational instruments, and the scores do not predict success in any career.

## Stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict), Vite 7 |
| Styling | Tailwind CSS 4 with design tokens in `src/styles/index.css` |
| Routing | React Router 7, one lazy chunk per role |
| State | Zustand, saved to `localStorage` through a repository |
| Charts | Recharts for the admin chart; the six-dimension hexagon is hand-drawn SVG |
| 3D | three.js for the live profile solid on the landing page, loaded on demand |
| Dialogs | Radix Dialog |
| Validation | Zod |
| Icons, fonts | Lucide; IBM Plex Sans Arabic and IBM Plex Sans, bundled (no network needed) |
| Tests | Vitest for the logic, Playwright for the full journey and the responsive checks |

## Install and run

Needs Node 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm run typecheck  # TypeScript, no emit
npm run build      # type check, then production build into dist/
npm run preview    # serve the production build
npm test           # unit tests
npm run e2e        # Playwright: builds, serves on :4173, runs the browser tests
```

The Playwright tests use a browser that is already installed (Edge by default). To use Chrome: `PW_CHANNEL=chrome npm run e2e`. To save screenshots while they run, set `SHOTS_DIR` to a folder.

## Trying the roles

There are no accounts and no passwords. Open the app and either:

- press **ابدأ رحلتك المهنية** on the landing page to enter as the beneficiary, or
- press **استكشف النموذج التفاعلي** to open `/demo` and pick a role.

Inside the app, the role switcher at the top of the sidebar (in the menu on a phone) moves between **مستفيد**, **مرشد** and **مدير**. Switching never clears data. The language toggle and **إعادة ضبط بيانات العرض** (reset demo data) sit at the bottom of the sidebar.

| Role | Signed in as | Home |
| --- | --- | --- |
| Beneficiary | the profile you create in onboarding | `/app/beneficiary` |
| Counselor | Dr. Hala Mansour, seven beneficiaries | `/app/counselor` |
| Admin | Nawaf Al-Salem | `/app/admin` |

## The main scenario

**جرّب رحلة المنصة كاملة** (in the sidebar, on `/demo` and in the landing footer) starts a guided tour of these eleven steps. It highlights the control for each step, marks a step done when you have actually done it, and can be closed at any time.

1. Start as the beneficiary.
2. Complete the four-step career profile.
3. Start the Career Interests Inventory. One question per screen; answers save as you go.
4. Read the report and send it to the counselor.
5. Switch to the counselor. The result is in the review list.
6. Open the beneficiary's file.
7. Add a recommendation, then a plan goal with tasks.
8. Switch back to the beneficiary.
9. Read the recommendation, open the plan and tick a task. Progress updates there, on the dashboard, and in the counselor's view.
10. Switch to the admin.
11. Edit a question. A new assessment version opens. Retake the assessment as the beneficiary to see the new wording; the earlier report is unchanged.

`e2e/journey.spec.ts` runs this whole scenario in a browser and fails on any console error.

## The scoring engine

`src/domain/scoring.ts` is a standalone module with no UI imports. Every question links to one or more of six dimensions (Analytical, Creative, Social, Practical, Organizational, Enterprising), each link with its own weight.

For a dimension `d`, on a scale from `min` to `max` (1 to 5 here):

```
raw(d)   = Σ weight(q, d) × (answer(q) − min)     over answered questions linked to d
cap(d)   = Σ weight(q, d) × (max − min)           over the same questions
score(d) = round(100 × raw(d) / cap(d))           0 to 100
```

- A dimension that no answered question feeds is `null` ("not measured"), not zero.
- An optional question left blank is left out of both sums.
- Dimensions are ranked by score. Ties keep a fixed order, so the same answers always give the same ranking.

Career suggestions come from a rule table in `src/data/catalog.ts`. Each career names the dimensions it draws on with a weight from 1 to 3. The agreement figure is the weighted mean of those dimensions' scores. Careers under 45 are not suggested and at most four are shown. Each suggestion in the report states which dimensions produced it and the beneficiary's score on each.

Nothing is typed in as a result. The seeded beneficiaries have stored answers, and their results are computed by this same engine when the data is created. `src/domain/scoring.test.ts` pins the behaviour.

To use the client's real instruments, replace the question banks and the rule table and, if the scoring method differs, the bodies of `scoreDimensions` and `matchCareer`. The screens only depend on the `AssessmentResult` shape.

### Versioning

`src/domain/versioning.ts`. An assessment has versions; an attempt stores the id of the version it was taken on plus the assessment title at that time. A version with at least one attempt is frozen. The first edit after that copies it into a new version and moves the assessment's current pointer, so old reports and scores never change. A version nobody has answered yet is edited in place. Renaming scale labels changes wording only and does not create a version.

### Plan progress

`src/domain/plan.ts`. A goal's progress is done tasks over total tasks. Plan progress counts tasks across goals, so a large goal weighs more than a small one. A goal's status follows its tasks (not started, in progress, completed) unless the counselor pauses it.

## What is built and what is simulated

### Works for real

All of this runs on shared state that survives a refresh.

- Onboarding and an editable career profile, with a completeness figure computed from seven checks.
- Three assessments with a one-question-per-screen runner: progress bar, previous and next, changing answers, a question map, number-key answers, a block on submitting while required questions are open, and a confirmation before submitting.
- The scoring engine, results that change with the answers, and a printable report (`Ctrl+P` gives a clean A4 document; save as PDF from the print dialog).
- Sharing a result with the counselor, the counselor's review queue, and "reviewed" status.
- Counselor recommendations (create, edit, delete) that appear in the beneficiary's account with an unread marker.
- A career plan builder for the counselor and a roadmap for the beneficiary; ticking tasks updates progress everywhere.
- Counselor private notes.
- Admin: create an assessment, edit its details, add, edit and delete questions, set the dimension, weight and a second dimension, rename the answer labels, activate and deactivate, and see the version history.
- Admin overview where every figure and chart is counted from the rows in the data, plus a user table with search, a role filter, view and edit.
- Arabic and English with direction, alignment, directional icons and chart axes switching together.
- Reset demo data.

### Simulated or preview only

- Sign-in. Each role maps to one seeded person; there is no authentication or authorization.
- Storage. Data lives in the browser's `localStorage`, not on a server.
- The question banks, scoring formula and career rule table are examples.
- Counseling sessions: booking saves to the demo data, but there is no calendar, video call or notification.
- Opportunities explorer: fictional listings with working search and filters.
- Career assistant: a scripted preview. It is not connected to any AI model; replies are templates filled from the demo data.
- Career content: browsing works, editing is not built.
- Parents, institutions, employers and mobile apps are described on the "What comes next" page only.

All people, organisations and figures are fictional.

## Project layout

```
src/
  domain/      types, scoring, plan progress, versioning (pure TypeScript, unit tested)
  data/        catalog (dimensions, questions, careers), seed data, repository
  store/       actions (pure functions on the database), Zustand stores, selectors
  i18n/        ar.ts and en.ts dictionaries, formatters
  components/  UI kit, app shell, charts, brand
  features/    landing, demo, beneficiary, report, counselor, admin, previews
  app/         router, role routes, demo session
e2e/           Playwright tests
```

The layers only point one way: `features` use `store` and `components`; `store` uses `domain` and `data`; `domain` imports nothing from React.

The design tokens and components are documented in the running app in the admin workspace under **نظام التصميم** (`/app/admin/design-system`).

## Moving to a real backend

The screens read data through a service layer, so moving to a server changes that layer and leaves the screens alone.

1. Database: each array in `DemoDatabase` (`src/domain/types.ts`) is a table: `users`, `beneficiary_profiles`, `assessments`, `assessment_versions`, `attempts`, `recommendations`, `goals`, `sessions` and so on. Questions and tasks are nested today and become child tables (`assessment_questions`, `question_dimension_links`, `career_tasks`). Bilingual text (`{ ar, en }`) becomes two columns or a translations table. PostgreSQL fits well.
2. API: every function in `src/store/actions.ts` is one use case with a clear input and output (`submitAttempt`, `saveRecommendation`, `saveQuestion`, `toggleTask`). Each becomes an endpoint. Scoring and versioning move to the server unchanged, since they are plain TypeScript; the client must not be the one that computes or stores a score.
3. Client: replace the bodies of the store actions with API calls and the `LocalStorageRepository` with a fetching layer (TanStack Query is a good fit). The components read the same shapes and do not change.
4. Auth: replace `src/app/session.ts` with a real session. Enforce on the server that a beneficiary reads only their own data, a counselor only their caseload and only results that were shared, and that only admins edit assessments. The UI already assumes these rules, but in the prototype they are not a security boundary.
5. Content: the client's validated instruments replace `src/data/catalog.ts`, loaded from the database and managed through the admin screens.
6. Before production: server-side validation of every input, audit logging for result access, data-protection review for minors' data, rate limiting, backups, and security headers set by the host (the build ships a Content-Security-Policy meta tag; `frame-ancestors` and HSTS must come from the server).

## Deploying a demo

The build is a static site in `dist/`, with no environment variables or API keys.

GitHub Pages: every push to `main` runs `.github/workflows/deploy.yml`, which runs the unit tests, builds with `VITE_BASE=/<repo>/` and publishes `dist/`. The build also writes `404.html` as a copy of `index.html`, so a deep link such as `/app/admin` loads the app on a host with no server-side routing.

Vercel or any other static host: serve `dist/` from the domain root and send unknown paths to `index.html`. `vercel.json` already does this and adds security headers.
