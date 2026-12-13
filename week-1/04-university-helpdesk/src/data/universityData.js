export const UNIVERSITY_INFORMATION = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." }
];

const TOPIC_ALIASES = {
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  fee: "fees",
  tuition: "fees",
  assignment: "assignments",
  submission: "assignments",
  submissions: "assignments",
  scholarships: "scholarship",
  libraries: "library"
};

/**
 * Deterministic lookup for internal university policy topics.
 * Normalizes whitespace/case and resolves common singular/plural aliases.
 */
export function lookupUniversityInformation(rawTopic) {
  if (typeof rawTopic !== "string" || !rawTopic.trim()) {
    return {
      found: false,
      requestedTopic: rawTopic ?? "",
      message: "Topic must be a non-empty string."
    };
  }

  const normalized = rawTopic.trim().toLowerCase();
  const canonicalTopic = TOPIC_ALIASES[normalized] || normalized;

  const exactMatch = UNIVERSITY_INFORMATION.find(
    (entry) => entry.topic.toLowerCase() === canonicalTopic
  );

  if (exactMatch) {
    return {
      found: true,
      topic: exactMatch.topic,
      information: exactMatch.information
    };
  }

  // Fallback substring match on known topic names (e.g., "library hours" -> "library")
  const partialMatch = UNIVERSITY_INFORMATION.find(
    (entry) =>
      normalized.includes(entry.topic.toLowerCase()) ||
      Object.entries(TOPIC_ALIASES).some(
        ([alias, target]) => target === entry.topic && normalized.includes(alias)
      )
  );

  if (partialMatch) {
    return {
      found: true,
      topic: partialMatch.topic,
      information: partialMatch.information
    };
  }

  return {
    found: false,
    requestedTopic: rawTopic.trim(),
    availableTopics: UNIVERSITY_INFORMATION.map((entry) => entry.topic),
    message: `No university policy information found for "${rawTopic.trim()}".`
  };
}
