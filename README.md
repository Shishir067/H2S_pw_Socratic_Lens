# Socratic Learning

Socratic Learning is a Socratic learning interface built for **PromptWars 2026, Challenge 3: Human-AI Interaction**. Instead of returning a wall of text, it introduces a concept in a few sentences and asks one guiding question. A live companion panel keeps verified Google Search sources, definitions, and a rolling summary close at hand.

## Run locally

1. Install Node.js 22 or newer and npm.
2. Install dependencies:
   ```sh
   npm install
   ```
3. Add a server-side Gemini key in `.env.local`:
   ```sh
   GEMINI_API_KEY=your_google_ai_studio_key
   ```
   The key is read only by the server API route and is never sent to the browser.
4. Start the development server:
   ```sh
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000).

Run the unit tests with `npm test`, check code with `npm run lint`, and create a production build with `npm run build`.

## Architecture

- `src/app/page.tsx` provides the responsive split-screen chat, accessible composer, starter concepts, and live knowledge companion.
- `src/app/api/learn/route.ts` validates prompts and conversation history, calls Gemini 2.5 Flash with Google Search grounding, and returns a normalized learning response.
- `src/lib/learn.ts` contains prompt validation and resilient JSON/source formatting shared by the API and Node test suite.
- `src/lib/learn.test.ts` uses Node's built-in test runner to cover prompt validation, JSON parsing fallback, and response formatting.

The app uses Next.js App Router, TypeScript, Tailwind CSS, and the `@google/genai` SDK. Requests are limited to 1,000 characters per learner prompt; the API keeps Gemini credentials on the server and returns a clear error if the service is not configured or available.
