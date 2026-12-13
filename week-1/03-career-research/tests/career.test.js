import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  buildCareerPrompt,
  extractFinalAgentText,
  validateCareerRequest
} from "../src/services/careerService.js";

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

test("validateCareerRequest accepts valid profiles including empty currentSkills and bonus weeksAvailable", () => {
  assert.equal(validateCareerRequest(null).valid, false);
  assert.equal(
    validateCareerRequest({
      targetRole: "",
      currentSkills: ["JS"],
      experienceLevel: "Fresher",
      location: "India"
    }).valid,
    false
  );
  assert.equal(
    validateCareerRequest({
      targetRole: "AI Engineer",
      currentSkills: "Python",
      experienceLevel: "Fresher",
      location: "India"
    }).valid,
    false
  );
  assert.equal(
    validateCareerRequest({
      targetRole: "AI Engineer",
      currentSkills: ["Python", "   "],
      experienceLevel: "Fresher",
      location: "India"
    }).valid,
    false
  );
  assert.equal(
    validateCareerRequest({
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 0
    }).valid,
    false
  );

  const beginner = validateCareerRequest({
    targetRole: " AI Engineer ",
    currentSkills: [],
    experienceLevel: " Fresher ",
    location: " Bengaluru, India ",
    weeksAvailable: 6
  });
  assert.equal(beginner.valid, true);
  assert.deepEqual(beginner.data, {
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Fresher",
    location: "Bengaluru, India",
    weeksAvailable: 6
  });
});

test("buildCareerPrompt formats empty skills and custom roadmap duration", () => {
  const prompt = buildCareerPrompt({
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 4
  });
  assert.match(prompt, /complete beginner/i);
  assert.match(prompt, /4 week\(s\)/);
});

test("extractFinalAgentText skips tool messages and extracts final AI text", () => {
  const text = extractFinalAgentText({
    messages: [
      { role: "user", content: "Analyze" },
      { role: "assistant", content: "", tool_calls: [{ name: "tavily_search", args: { query: "test" } }] },
      { role: "tool", content: "{\"results\": []}" },
      { role: "assistant", content: "1. Current Market Requirements\n..." }
    ]
  });
  assert.equal(text, "1. Current Market Requirements\n...");
});

test("POST /career/analyze returns 400 on invalid input without calling agent", async () => {
  let called = false;
  const mockAgent = {
    invoke: async () => {
      called = true;
      return { messages: [] };
    }
  };
  const { baseUrl, close } = await startTestServer(mockAgent);

  try {
    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(res.status, 400);
    assert.equal(called, false);
  } finally {
    await close();
  }
});

test("POST /career/analyze returns 200 with only final response string", async () => {
  const mockAgent = {
    invoke: async () => ({
      messages: [
        { role: "user", content: "prompt" },
        { role: "assistant", content: "", tool_calls: [{ name: "tavily_search", args: { query: "Backend Developer India" } }] },
        { role: "tool", content: "{\"url\":\"https://example.com/jobs\"}" },
        { role: "assistant", content: "1. Market Requirements...\n6. Source URLs: https://example.com/jobs" }
      ]
    })
  };
  const { baseUrl, close } = await startTestServer(mockAgent);

  try {
    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Backend Developer",
        currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.match(body.response, /Market Requirements/);
  } finally {
    await close();
  }
});

test("POST /career/analyze returns 502 on agent failure or empty final output", async () => {
  const failing = await startTestServer({
    invoke: async () => {
      throw new Error("Tavily error");
    }
  });
  const empty = await startTestServer({
    invoke: async () => ({ messages: [{ role: "tool", content: "raw tool output" }] })
  });

  try {
    const payload = {
      targetRole: "Frontend Developer",
      currentSkills: ["React"],
      experienceLevel: "Fresher",
      location: "Remote"
    };

    const r1 = await fetch(`${failing.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    assert.equal(r1.status, 502);

    const r2 = await fetch(`${empty.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    assert.equal(r2.status, 502);
  } finally {
    await failing.close();
    await empty.close();
  }
});
