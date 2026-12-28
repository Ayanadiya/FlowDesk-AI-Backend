
import { GoogleGenAI, Type } from "@google/genai";

export interface GeneratedTask {
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  estimatedHours: number;
}

export async function generateTaskPlan(
  projectDescription: string
): Promise<GeneratedTask[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
You are an experienced software project manager.

Create a practical, ordered task plan for the following project:

${projectDescription}

Instructions:
1. Break the project into clear, actionable development tasks.
2. Arrange tasks in the order they should be completed.
3. Each task must have a concise title.
4. Include a useful description of the work involved.
5. Assign priority: low, medium, or high.
6. Estimate the effort in hours as a positive whole number.
7. Generate between 5 and 12 tasks.
8. Avoid vague or duplicate tasks.
9. Consider frontend, backend, database, testing and deployment when relevant.
`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                priority: {
                  type: Type.STRING,
                  enum: ["low", "medium", "high"]
                },
                estimatedHours: { type: Type.INTEGER }
              },
              required: [
                "title",
                "description",
                "priority",
                "estimatedHours"
              ]
            }
          }
        },
        required: ["tasks"]
      }
    }
  });

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsed: { tasks?: GeneratedTask[] };

  try {
    parsed = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }

  if (
    !Array.isArray(parsed.tasks) ||
    parsed.tasks.length < 5 ||
    parsed.tasks.length > 12
  ) {
    throw new Error("Gemini returned an invalid number of tasks.");
  }

  const validPriorities = ["low", "medium", "high"];

  for (const task of parsed.tasks) {
    if (
      typeof task.title !== "string" ||
      !task.title.trim() ||
      typeof task.description !== "string" ||
      !task.description.trim() ||
      !validPriorities.includes(task.priority) ||
      !Number.isInteger(task.estimatedHours) ||
      task.estimatedHours <= 0
    ) {
      throw new Error("Gemini returned an invalid task.");
    }
  }

  return parsed.tasks;
}
