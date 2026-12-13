import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { lookupUniversityInformation } from "../data/universityData.js";

/**
 * Custom LangChain tool to retrieve official university policy facts by topic.
 */
export const getUniversityInformationTool = tool(
  async ({ topic }) => {
    console.log(`[Helpdesk Tool Called] get_university_information(topic="${topic}")`);
    const result = lookupUniversityInformation(topic);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieves official university policy information for a specific topic such as attendance, examination, fees, library, assignments, or scholarship. Call this once per topic before answering any university policy question.",
    schema: z.object({
      topic: z
        .string()
        .trim()
        .min(1, "Topic cannot be empty")
        .describe(
          "The university policy topic to look up (e.g., attendance, examination, fees, library, assignments, scholarship)."
        )
    })
  }
);
