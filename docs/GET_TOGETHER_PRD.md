# **GET-TOGETHER — PRODUCT REQUIREMENTS DOCUMENT (PRD)**

Version 1.0 · Product specification · MVP

## **1. Project overview**

### **What we are building**

Get-Together is a mobile-first web application designed for hosting interactive question games during social gatherings, get-togethers and parties.

The application allows a host to prepare a game session beforehand, upload questions, organize them into categories, and start the session when they arrive at the venue.

Other participants join the session by scanning a QR code. Once everyone has joined, participants can spin a virtual wheel to randomly select a question category, reveal questions, answer them and invite other participants to contribute.

Every participant sees the same game activity in real time on their individual devices.

**The core idea:**

Prepare questions → Create session → Start session → Scan QR code → Join game → Spin category → Reveal question → Answer → Next participant spins → Complete game.

### **Product objectives**

1. Make preparation possible before the actual event.
2. Make joining a session quick and simple.
3. Provide synchronized gameplay across multiple mobile devices.
4. Make question selection random and category-based.
5. Prevent questions from repeating.
6. Allow participants to involve other participants in questions.
7. Provide a summary when the game finishes.

## **2. Technology stack**

The application should use technologies that are relatively easy to maintain and can be deployed using free hosting services.

| Component        | Technology        | Purpose                           |
| ---------------- | ----------------- | --------------------------------- |
| Frontend         | React             | User interface                    |
| Language         | TypeScript        | Type safety                       |
| Build tool       | Vite              | Development and production builds |
| Styling          | Tailwind CSS      | Responsive interface              |
| Icons            | Lucide React      | Interface icons                   |
| Routing          | React Router      | Application navigation            |
| Backend          | Supabase          | Backend infrastructure            |
| Authentication   | Supabase Auth     | User accounts                     |
| Database         | PostgreSQL        | Application data                  |
| Realtime         | Supabase Realtime | Multiplayer synchronization       |
| File storage     | Supabase Storage  | Optional document storage         |
| Frontend hosting | Vercel Hobby      | Free frontend deployment          |

### **Hosting architecture**

The frontend and backend will be hosted separately but connected.

```plaintext
              USERS
                |
                |
       MOBILE / DESKTOP BROWSER
                |
                |
       REACT + TYPESCRIPT APP
                |
                |
          VERCEL HOSTING
                |
                |
          SUPABASE BACKEND
                |
       ---------------------
       |         |         |
      AUTH    DATABASE   REALTIME
       |         |         |
       ---------------------
                |
          FILE STORAGE
           (OPTIONAL)
```

### **Hosting explanation**

- **Vercel:** Hosts the React application and makes it accessible through a public URL.
- **Supabase:** Handles authentication, database operations and real-time communication.
- **PostgreSQL:** Stores users, sessions, categories, questions and game history.
- **Supabase Realtime:** Ensures that when something happens on one phone, other connected phones receive the update.

There is no need to build a separate Node.js or PHP backend for the first version.

**Important:** Vercel Hobby and Supabase Free have usage limits. Check their current pricing and restrictions before the event. Supabase free projects may pause after inactivity, so test the project shortly before the gathering.

## **3. User accounts and authentication**

Every user must have an account before creating or joining a session.

### **Registration**

Users should be able to register using:

- Email address.
- Password.
- Username.
- Display name.

Usernames must be unique.

### **User capabilities**

Every registered account should be able to:

- Create a session.
- Host a session.
- Join another person's session.
- Participate in a game.
- View previously created sessions.
- View sessions they have joined.

A user does not need a separate host or participant account.

The same account can perform both roles.

### **Host**

The host is the person who creates the session.

The host can:

- Create and configure sessions.
- Upload questions.
- Manage categories.
- Edit questions.
- Start and end sessions.
- Generate and display QR codes.
- View participants.
- Remove participants.
- Pause or resume the game.
- Skip questions.
- Participate in the game.

### **Participant**

A participant is a registered user who joins an active session.

Participants can:

- Join sessions.
- Spin the wheel.
- Reveal questions.
- Invite another participant to contribute.
- Accept or decline invitations.
- Mark questions as answered when authorized.

**Important:** The host must also be able to participate like every other player.

## **4. Application navigation**

The application should have a simple mobile-first navigation system.

Recommended bottom navigation:

| Navigation  | Function                         |
| ----------- | -------------------------------- |
| Home        | Dashboard and overview           |
| My Sessions | Created and joined sessions      |
| Join (+)    | Join a session using QR or code  |
| Profile     | Account information and settings |

The Join button should be visually prominent because it is an important action during the event.

## **5. Session creation and preparation**

The host should be able to prepare everything before arriving at the venue.

### **Create session**

When the user clicks **Create Session**, display a form containing:

- Session name.
- Description (optional).
- Event date (optional).
- Event time (optional).
- Venue (optional).

After creating the session, the host proceeds to question management.

### **Session statuses**

A session should have the following statuses:

| Status    | Meaning                        |
| --------- | ------------------------------ |
| Draft     | Session is being prepared      |
| Scheduled | Session is ready for the event |
| Live      | Game is currently running      |
| Paused    | Game has temporarily stopped   |
| Completed | Game has ended                 |
| Cancelled | Session has been cancelled     |

A scheduled session must not automatically start.

The host must manually click **Start Session** when ready.

## **6. Categories and question management**

This is one of the most important parts of the application.

The application must support default categories and custom categories.

### **Default categories**

Suggested defaults:

- General
- Personal
- Friendship
- Relationships
- Childhood
- Funny Moments
- Memories
- Dreams and Goals
- Would You Rather
- Random Questions

These categories should be editable.

The host should also be able to create new categories by typing their preferred category name.

### **Question structure**

Every question should contain:

| Field    | Description                        |
| -------- | ---------------------------------- |
| Question | Actual question text               |
| Category | Category the question belongs to   |
| Type     | How the question should be handled |

### **Question types**

There should be three primary types.

**1. General**

Questions that can be answered openly by the group or a participant.

**2. Personal**

Questions intended to be personal. The application does not automatically assign an answerer. The group decides who should answer.

**3. Ask Someone**

Questions that can be directed to another participant or used with the Ask Someone feature.

Category and question type must remain separate.

For example:

- Category: Friendship
- Type: Personal
- Question: What is something you have never told your friends?

## **7. Uploading questions**

The host should not have to enter every question manually.

The application should support uploading question documents.

### **Supported formats**

For the MVP:

- PDF (text-based PDFs).
- DOCX.
- CSV.
- XLSX.
- TXT.

Scanned PDFs and image-only documents are not required in the first version.

### **Import workflow**

1. Host selects Upload Questions.
2. Host selects a document.
3. Application extracts the questions.
4. Application identifies category headings where available.
5. Application matches detected categories against categories already configured in the session.
6. Application identifies question types where explicitly provided.
7. Application displays an import-review screen.
8. Host reviews and corrects the questions.
9. Host confirms the import.
10. Questions are saved to the session.

### **Category matching**

The application must match uploaded questions to categories that the host has already created or selected.

Example uploaded document:

```plaintext
CATEGORY: FRIENDSHIP

1. What makes someone a good friend?
2. What is your favourite memory with a friend?

CATEGORY: PERSONAL

1. What is something you are afraid to tell people?
2. What is one thing you wish people understood about you?
```

If the document contains category headings, the application should match those headings against the existing categories.

If a category does not match:

- Flag it as unmatched.
- Allow the host to select an existing category.
- Allow the host to create a new category.

If a question has no category, allow the host to assign one.

Do not silently guess categories or question types.

### **Import review screen**

The host should be able to:

- Edit extracted questions.
- Delete questions.
- Change categories.
- Change question types.
- Assign categories in bulk.
- Identify duplicates.
- View import warnings.
- Confirm the import.

No questions should be saved until the host confirms.

### **Recommended parsing tools**

- PDF.js: [https://mozilla.github.io/pdf.js/](https://mozilla.github.io/pdf.js/?utm_source=chatgpt.com)
- Mammoth.js: [https://github.com/mwilliamson/mammoth.js](https://github.com/mwilliamson/mammoth.js?utm_source=chatgpt.com)
- SheetJS: [https://docs.sheetjs.com/](https://docs.sheetjs.com/?utm_source=chatgpt.com)

Use deterministic parsing for the MVP. AI categorization is not a required dependency.

## **8. Starting and joining a session**

When the host arrives at the venue, they open their prepared session.

### **Host workflow**

1. Open My Sessions.
2. Select the scheduled session.
3. Review the session details.
4. Click **Start Session**.
5. Application changes the status to Live.
6. Application generates a secure joining QR code.
7. Host displays the QR code.

The screen should show:

- Session name.
- QR code.
- Manual joining code.
- Number of participants.
- Participant usernames.
- Online/offline status.
- Start game controls.

### **Participant workflow**

1. Open the application.
2. Sign in.
3. Click the Join (+) button.
4. Select Scan QR Code.
5. Scan the host's QR code.
6. Application validates the invitation.
7. User joins the session.
8. User appears in the participant list.

Provide manual code entry as an alternative if camera access is unavailable.

The QR code should contain a secure invitation token, not a raw database ID.

Joining requires authentication.

## **9. Live gameplay**

The game should be synchronized across all connected devices.

### **Main gameplay principle**

**The spinner selects a CATEGORY, not a QUESTION.**

The actual question is revealed after the category has been selected.

### **Gameplay workflow**

**Step 1: Spin**

When no question is currently active, any participant can click:

**Spin for a Question**

The wheel starts spinning.

**Step 2: Select category**

The application randomly selects an available category.

The wheel displays the category name.

Example:

ILLUSTRATIVE GAME STATE

# **FRIENDSHIP**

Category selected

## **Ready to reveal?**

The question remains hidden until the spinner reveals it.

All participants should see the selected category.

**Step 3: Reveal question**

The participant who initiated the spin clicks:

**Reveal Question**

The application randomly selects an unused question from the selected category.

**Step 4: Display question**

Every participant sees the same information:

- Question.
- Category.
- Question type.
- Name of the participant who spun.
- Current round status.

Example:

QUESTION REVEALED

FRIENDSHIP · PERSONAL

# **What is one thing you have never told your closest friends?**

Selected by Precious

**Step 5: Answer**

Participants discuss the question.

When the discussion is complete, the person who spun clicks:

**Answered**

The application closes the round.

**Step 6: Next participant**

The game returns to the category wheel.

Another participant can now spin.

### **Randomization requirements**

- Categories must be selected randomly.
- Only categories containing unused questions should be eligible.
- Questions must be randomly selected within the selected category.
- Questions must not repeat during the same session.
- Selection must happen on the backend.
- Only one active round is permitted per session.

Do not implement a fixed participant turn order.

## **10. Ask Someone feature**

This is an additional gameplay feature.

When a question has been revealed, participants should have an option to direct another participant to contribute.

### **Workflow**

1. Participant clicks **Ask Someone**.
2. Application displays the current participant list.
3. Participant selects another user.
4. Application sends a contribution invitation.
5. Everyone receives an in-game notification.

Example notification:

**Contribution invitation**

**Precious has chosen James to contribute to this question.**

James has been invited to respond.

The selected participant receives:

**Precious has invited you to contribute to this question.**

They can choose:

- Accept
- Decline

When they accept, everyone sees that the invitation was accepted.

The selected person then contributes verbally to the discussion.

### **Rules**

- Users cannot invite themselves.
- Only current session participants can be invited.
- Duplicate pending invitations should be prevented.
- Invitations expire when the round closes.
- Accepting an invitation does not automatically complete the question.
- The original spinner remains responsible for marking the question answered.
- The host can override the round if necessary.

There is no need for voice or text chat in the MVP.

## **11. Realtime notifications**

The application should use in-app notifications.

Examples:

- A participant joined the session.
- A category has been selected.
- A question has been revealed.
- A participant invited someone to contribute.
- An invitation was accepted.
- An invitation was declined.
- A question has been marked answered.
- The host paused the session.
- The session has ended.

Notifications must appear on all relevant connected devices.

Browser vibration can be supported where available, but must not be required.

## **12. Session completion and summary**

The application should automatically detect when all eligible questions have been used.

When this happens:

1. Disable further spinning.
2. Notify all participants.
3. Display a session-completed screen.
4. Generate a summary.

### **Summary information**

The summary should contain:

- Session name.
- Session date.
- Number of participants.
- Number of questions revealed.
- Number of questions answered.
- Number of skipped questions.
- Categories used.
- Question history.
- Contribution invitations sent and accepted.

The host should also be able to manually end the session.

Do not claim that the application records spoken answers.

## **13. Database architecture**

The following tables are recommended.

| Table                    | Responsibility                 |
| ------------------------ | ------------------------------ |
| profiles                 | User profiles                  |
| sessions                 | Session information            |
| categories               | Session categories             |
| questions                | Questions and their categories |
| session_participants     | Session membership             |
| game_rounds              | Active and completed rounds    |
| used_questions           | Prevent question repetition    |
| contribution_invitations | Ask Someone invitations        |
| session_events           | Game activity history          |
| question_imports         | Uploaded document metadata     |

### **Important database requirements**

- Use UUID primary keys.
- Use foreign keys.
- Add timestamps.
- Enforce unique usernames.
- Prevent duplicate session membership.
- Prevent duplicate question usage within a session.
- Maintain an accurate event history.

### **Game synchronization**

Use Supabase database functions/RPC for important gameplay actions.

These operations should include:

- Joining sessions.
- Starting sessions.
- Spinning.
- Selecting categories.
- Revealing questions.
- Inviting participants.
- Accepting invitations.
- Completing rounds.
- Ending sessions.

Use database transactions and row locking to prevent multiple simultaneous spins from creating multiple active rounds.

The database must be the source of truth.

## **14. Security requirements**

Even though the application is intended for private use, security must be implemented properly.

Requirements:

1. Enable Row Level Security (RLS).
2. Only session members can access private session information.
3. Only hosts can edit their session configuration.
4. Only authorized participants can perform gameplay actions.
5. Validate permissions inside backend/database operations.
6. Never expose Supabase service-role keys in frontend code.
7. Use secure and revocable QR invitation tokens.
8. Validate uploaded documents.
9. Prevent unauthorized question access.
10. Protect join codes against repeated guessing.
11. Validate all user inputs.
12. Never trust client-submitted roles or user IDs.

## **15. User interface and design direction**

The design should feel like a premium party-game application.

### **Visual direction**

- Dark interface with clear contrast.
- Premium and modern visual language.
- Strong typography.
- Large, readable question cards.
- Attractive category wheel.
- Smooth but short animations.
- Clean participant list.
- Clear notifications.
- Mobile-first layouts.

Avoid:

- Generic dashboard templates.
- Excessive gradients.
- Unnecessary glassmorphism.
- Overloaded interfaces.
- Random decorative icons.
- Emoji used as interface icons.
- Excessive animations.

Use Lucide React for icons.

### **Visual references**

These links are for design inspiration. They are not assets to copy directly.

**Spinning wheel interface**

[https://www.google.com/search?tbm=isch&q=mobile+party+game+spinning+wheel+UI](https://www.google.com/search?tbm=isch\&q=mobile+party+game+spinning+wheel+UI\&utm_source=chatgpt.com)

**Multiplayer lobby interface**

[https://www.google.com/search?tbm=isch&q=dark+mobile+multiplayer+game+lobby+UI](https://www.google.com/search?tbm=isch\&q=dark+mobile+multiplayer+game+lobby+UI\&utm_source=chatgpt.com)

**QR joining interface**

[https://www.google.com/search?tbm=isch&q=mobile+QR+code+join+room+app+UI](https://www.google.com/search?tbm=isch\&q=mobile+QR+code+join+room+app+UI\&utm_source=chatgpt.com)

**Question card interface**

[https://www.google.com/search?tbm=isch&q=mobile+question+card+party+game+UI](https://www.google.com/search?tbm=isch\&q=mobile+question+card+party+game+UI\&utm_source=chatgpt.com)

The coding agent should create original designs based on the product requirements.

## **16. Required application screens**

1. Landing page.
2. Sign-up page.
3. Sign-in page.
4. Profile setup.
5. Home dashboard.
6. My Sessions.
7. Create Session.
8. Edit Session.
9. Category Manager.
10. Question Manager.
11. Upload Questions.
12. Import Review.
13. Session Details.
14. Start Session.
15. QR Code Lobby.
16. Join Session.
17. QR Scanner.
18. Manual Join Code.
19. Participant Lobby.
20. Category Spinner.
21. Category Selected.
22. Question Revealed.
23. Ask Someone.
24. Contribution Invitation.
25. Round Completed.
26. Session Completed.
27. Session Summary.
28. Profile and Settings.

Include loading, empty, error, offline and reconnecting states.

## **17. Deployment instructions**

### **Supabase**

1. Create a Supabase account.
2. Create a new project.
3. Configure authentication.
4. Create the database tables.
5. Apply database migrations.
6. Configure RLS policies.
7. Configure Realtime authorization.
8. Configure Storage if required.

Official website:

[https://supabase.com/](https://supabase.com/?utm_source=chatgpt.com)

### **Vercel**

1. Create a Vercel account.
2. Connect the project's Git repository.
3. Import the React application.
4. Select Vite as the framework.
5. Set the build command to `npm run build`.
6. Set the output directory to `dist`.
7. Add the Supabase environment variables.
8. Deploy.

Official website:

[https://vercel.com/](https://vercel.com/?utm_source=chatgpt.com)

### **Environment variables**

Create a `.env.local` file:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_OR_PUBLISHABLE_KEY
```

Use the current public/publishable key provided by Supabase.

Never put service-role keys or database passwords in frontend environment variables.

## **18. Official technical documentation**

The coding agent must consult these official resources before implementation.

### **Frontend**

- React: [https://react.dev/learn](https://react.dev/learn?utm_source=chatgpt.com)
- Vite: [https://vite.dev/guide/](https://vite.dev/guide/?utm_source=chatgpt.com)
- React Router: [https://reactrouter.com/start/library/installation](https://reactrouter.com/start/library/installation?utm_source=chatgpt.com)
- Tailwind CSS: [https://tailwindcss.com/docs](https://tailwindcss.com/docs?utm_source=chatgpt.com)

### **Hosting**

- Vercel Vite deployment: [https://vercel.com/docs/frameworks/frontend/vite](https://vercel.com/docs/frameworks/frontend/vite?utm_source=chatgpt.com)
- Vercel Hobby plan: [https://vercel.com/docs/plans/hobby](https://vercel.com/docs/plans/hobby?utm_source=chatgpt.com)
- Vercel limits: [https://vercel.com/docs/limits](https://vercel.com/docs/limits?utm_source=chatgpt.com)

### **Backend**

- Supabase documentation: [https://supabase.com/docs](https://supabase.com/docs?utm_source=chatgpt.com)
- Supabase Auth: [https://supabase.com/docs/guides/auth](https://supabase.com/docs/guides/auth?utm_source=chatgpt.com)
- PostgreSQL RLS: [https://supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security?utm_source=chatgpt.com)
- Database functions: [https://supabase.com/docs/guides/database/functions](https://supabase.com/docs/guides/database/functions?utm_source=chatgpt.com)
- Realtime: [https://supabase.com/docs/guides/realtime](https://supabase.com/docs/guides/realtime?utm_source=chatgpt.com)
- Realtime Broadcast: [https://supabase.com/docs/guides/realtime/broadcast](https://supabase.com/docs/guides/realtime/broadcast?utm_source=chatgpt.com)
- Realtime Presence: [https://supabase.com/docs/guides/realtime/presence](https://supabase.com/docs/guides/realtime/presence?utm_source=chatgpt.com)
- Supabase Storage: [https://supabase.com/docs/guides/storage](https://supabase.com/docs/guides/storage?utm_source=chatgpt.com)
- Supabase pricing: [https://supabase.com/pricing](https://supabase.com/pricing?utm_source=chatgpt.com)

### **File processing**

- PDF.js: [https://mozilla.github.io/pdf.js/](https://mozilla.github.io/pdf.js/?utm_source=chatgpt.com)
- Mammoth.js: [https://github.com/mwilliamson/mammoth.js](https://github.com/mwilliamson/mammoth.js?utm_source=chatgpt.com)
- SheetJS: [https://docs.sheetjs.com/](https://docs.sheetjs.com/?utm_source=chatgpt.com)

### **QR code**

- QR Code Styling: [https://github.com/kozakdenys/qr-code-styling](https://github.com/kozakdenys/qr-code-styling?utm_source=chatgpt.com)
- HTML5 QR Code: [https://github.com/mebjas/html5-qrcode](https://github.com/mebjas/html5-qrcode?utm_source=chatgpt.com)

## **19. Development phases**

The coding agent should develop the application in stages.

### **Phase 0: Inspection and planning**

- Inspect existing repository.
- Read existing documentation.
- Confirm project structure and dependencies.
- Review official documentation.
- Prepare architecture and database design.
- Create a Git checkpoint.

### **Phase 1: Foundation**

- Initialize React, TypeScript and Vite.
- Configure Tailwind CSS.
- Configure routing.
- Configure Lucide icons.
- Implement authentication.
- Implement user profiles.
- Build dashboard and navigation.

### **Phase 2: Session management**

- Create sessions.
- Edit sessions.
- Manage categories.
- Manage questions.
- Upload documents.
- Extract and categorize questions.
- Implement import review.

### **Phase 3: Joining and lobby**

- Start sessions.
- Generate QR codes.
- Implement QR scanning.
- Implement manual joining.
- Register participants.
- Display participant lists.
- Implement realtime presence.

### **Phase 4: Gameplay**

- Build category spinner.
- Implement random category selection.
- Implement random question selection.
- Implement question reveal.
- Synchronize gameplay.
- Implement Ask Someone.
- Implement answered functionality.
- Implement pause, resume and skip.

### **Phase 5: Completion**

- Detect question exhaustion.
- Generate session summaries.
- Implement session history.
- Test all gameplay operations.

### **Phase 6: Testing and deployment**

- Test authentication.
- Test multiple participants.
- Test simultaneous spins.
- Test question randomization.
- Test QR joining.
- Test realtime synchronization.
- Test mobile responsiveness.
- Audit RLS and security.
- Deploy to Vercel.
- Test the production application.

## **20. Testing and acceptance criteria**

The application must not be considered complete simply because the interface looks finished.

The following must work:

### **Authentication**

- Users can register and sign in.
- Usernames are unique.
- Users can sign out.

### **Session preparation**

- Users can create sessions.
- Users can save sessions for later.
- Users can create custom categories.
- Users can add questions.
- Users can upload supported documents.
- Imported questions can be reviewed and corrected.

### **Joining**

- Host can start a session.
- QR code works.
- Manual joining code works.
- Registered users can join.
- Host appears as a participant.
- Duplicate membership is prevented.

### **Gameplay**

- Multiple phones display the same game state.
- Any participant can spin.
- Category selection is random.
- Questions are revealed only after category selection.
- Questions are randomly selected within categories.
- Questions do not repeat.
- Only one active round exists at a time.
- Participants can invite other participants.
- Invitees can accept or decline.
- Everyone sees invitation updates.
- The spinner can mark the question answered.
- The next spin becomes available after the round closes.

### **Completion**

- Application detects exhausted questions.
- Session summary is accurate.
- Host can manually end a session.

### **Security and deployment**

- RLS prevents unauthorized access.
- No service-role key is exposed.
- Reconnection restores the game state.
- Application works on real mobile devices.
- Production deployment is functional.

## **21. Instructions to the coding agent**

This document is the product source of truth.

Before writing code:

1. Inspect the repository and all existing documentation.
2. Understand the project structure.
3. Identify existing implementations.
4. Read the official documentation provided in this PRD.
5. Prepare a short implementation plan.
6. Design the database and security policies before building gameplay.

During development:

- Use TypeScript strictly.
- Build reusable components.
- Separate UI, database operations and business logic.
- Use proper Supabase integration.
- Keep authorization on the backend.
- Do not expose secrets.
- Do not substitute mock functionality for real functionality.
- Do not introduce unrequested features.
- Do not silently change the requirements.
- Use real Lucide icons.
- Avoid generic AI-generated designs.
- Keep documentation updated.

After each phase:

1. Run the production build.
2. Run type checking.
3. Run linting.
4. Run relevant tests.
5. Inspect browser console errors.
6. Test mobile responsiveness.
7. Verify the actual functionality.
8. Document completed work and outstanding issues.
9. Fix failures before proceeding.

### **Definition of done**

The project is complete when:

- The application builds successfully.
- Type checking and linting pass.
- Critical tests pass.
- Security policies are verified.
- Multiple phones can join the same session.
- Gameplay synchronizes across all devices.
- Category and question selection work randomly.
- Questions do not repeat.
- Ask Someone works correctly.
- Reconnection restores the current game state.
- The production application is deployed and verified on Vercel.

## **22. Final product definition**

Get-Together is a mobile web application that allows people to create, host and participate in interactive question games.

The host prepares a session and its questions before the event. At the venue, the host starts the session and shares a QR code. Registered participants join using their phones.

Participants take turns spinning a category wheel. The application randomly selects a category, reveals an unused question, and displays it to everyone. Participants answer questions, invite others to contribute, and continue playing until the question pool is exhausted.

The experience should be simple enough for anyone to understand within a few seconds of joining.

**The priority is a functional, synchronized and enjoyable group game — not an overloaded application.**

*End of PRD — Version 1.0*