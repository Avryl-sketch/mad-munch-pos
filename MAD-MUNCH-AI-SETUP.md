# Mad Munch AI integration (local Ollama)

This package adds a shared floating AI chat widget to the existing Mad Munch admin and guest HTML pages. It keeps your existing HTML/CSS/JS and Supabase setup and adds these files:

- `css/mad-munch-ai.css` — floating chat UI
- `js/mad-munch-ai.js` — chat, browser voice input, spoken replies, optional image attachment
- `ai-server.js` — small local Node.js proxy to Ollama
- `package.json` — `npm start` command

## Run it

1. Install Node.js 18 or newer if needed.
2. Open a terminal in this project folder (the folder containing `package.json`).
3. Make sure Ollama is installed and running.
4. In a terminal, check/install the model:
   `ollama pull gemma4:e2b`
5. Start the AI proxy:
   `npm start`
6. In a second VS Code terminal, start Live Server from `index.html` (or your preferred page).
7. Click the orange ✦ button at the bottom-right of the website.

The AI server runs at `http://127.0.0.1:3001` and expects Ollama at `http://127.0.0.1:11434`. To change these, set `PORT`, `OLLAMA_URL`, or `OLLAMA_MODEL` environment variables before `npm start`.

## Important limits and security

- This initial integration provides general Mad Munch help, chat history within the open widget, browser speech recognition where supported, text-to-speech, and optional image input forwarded to Ollama. Image understanding depends on whether the selected Ollama model supports images.
- It does NOT yet query or modify live Supabase orders, payments, inventory, or customer records. That should be added as a separate, permission-checked backend feature; do not expose a Supabase service-role key in browser code.
- Do not expose port 3001 or Ollama to the public internet. This server is intended for local development only and has no user authentication/rate limiting.
- The website uses the current local API URL `http://localhost:3001`. If you host the website elsewhere, deploy a secured backend and update the API base accordingly.
- Existing invoice email automation and Supabase configuration were left unchanged.
