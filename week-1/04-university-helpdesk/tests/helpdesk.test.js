import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { lookupUniversityInformation } from "../src/data/universityData.js";
import { getUniversityInformationTool } from "../src/tools/universityTool.js";
import { validateHelpdeskRequest } from "../src/services/helpdeskService.js";

async function startTestServer(mockAgent) {
  const app = createApp({ agent: mockAgent });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("lookupUniversityInformation matches known topics, aliases, and returns not-found for unknown", () => {
  assert.deepEqual(lookupUniversityInformation("  ATTENDANCE  "), {
    found: true,
    topic: "attendance",
    information: "Students must maintain a minimum attendance of 75%."
  });
  assert.equal(lookupUniversityInformation("exams").topic, "examination");
  assert.equal(lookupUniversityInformation("library hours").topic, "library");
  assert.equal(lookupUniversityInformation("hostel wifi").found, false);
});

test("get_university_information tool validates input with Zod and executes lookup", async () => {
  const rawResult = await getUniversityInformationTool.invoke({ topic: "fees" });
  const parsed = JSON.parse(rawResult);
  assert.equal(parsed.found, true);
  assert.match(parsed.information, /December 5/);

  const notFound = JSON.parse(
    await getUniversityInformationTool.invoke({ topic: "hostel Wi-Fi password" })
  );
  assert.equal(notFound.found, false);

  await assert.rejects(() => getUniversityInformationTool.invoke({ topic: 123 }));
  await assert.rejects(() => getUniversityInformationTool.invoke({ topic: "   " }));
});

test("POST /helpdesk/chat validates prompt, returns final response, and handles failures", async () => {
  assert.equal(validateHelpdeskRequest({ prompt: "" }).valid, false);

  const mockAgent = {
    invoke: async ({ messages }) => {
      assert.equal(messages[0].content, "What happens if my attendance is 70%?");
      return {
        messages: [
          { role: "user", content: messages[0].content },
          { role: "tool", content: "{\"found\":true,\"topic\":\"attendance\"}" },
          {
            role: "assistant",
            content: "The university requires at least 75% attendance. Your 70% attendance is below the threshold."
          }
        ]
      };
    }
  };

  const { baseUrl, close } = await startTestServer(mockAgent);
  try {
    const badRes = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "   " })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "What happens if my attendance is 70%?" })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.match(body.response, /75%/);
  } finally {
    await close();
  }
});
