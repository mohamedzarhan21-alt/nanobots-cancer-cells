// A tiny fake of the SovereignEG chat API for end-to-end tests. It never talks to the internet.
import { createServer } from "node:http";

export const FAKE_AI_PORT = 8199;
export const FAKE_AI_KEY = "fake-key-for-tests";

export function startFakeAi() {
  const server = createServer((request, response) => {
    if (request.method !== "POST" || !request.url?.endsWith("/chat/completions")) {
      response.writeHead(404).end();
      return;
    }
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", () => {
      if (request.headers.authorization !== `Bearer ${FAKE_AI_KEY}`) {
        response.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "bad key" } }));
        return;
      }
      const body = JSON.parse(raw);
      const messages = body.messages;
      const system = messages[0].content;
      const last = messages[messages.length - 1].content;
      if (last.includes("trigger-limit")) {
        response.writeHead(429, { "content-type": "application/json", "retry-after": "1" }).end(JSON.stringify({ error: { code: "rate_limit_exceeded" } }));
        return;
      }
      const role = /The person is: (.*)/.exec(system)?.[1] ?? "?";
      const page = /They are currently on: (.*)/.exec(system)?.[1] ?? "?";
      const turns = messages.length - 2;
      const isArabic = /[؀-ۿ]/.test(last);
      const text = isArabic
        ? `رد تجريبي من الموديل | الدور: ${role} | الصفحة: ${page} | الرسائل السابقة: ${turns}`
        : `FAKE-AI answer | role: ${role} | page: ${page} | earlier turns: ${turns}`;
      response.writeHead(200, { "content-type": "application/json" }).end(
        JSON.stringify({ choices: [{ message: { role: "assistant", content: `<think>hidden plan</think>${text}` } }] }),
      );
    });
  });
  server.listen(FAKE_AI_PORT, "127.0.0.1");
  return server;
}
