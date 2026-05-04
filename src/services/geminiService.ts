import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Correction {
  original: string;
  corrected: string;
  explanation: string;
  category: 'grammar' | 'vocabulary' | 'naturalness';
}

export interface TeacherResponse {
  reply: string;
  translation?: string;
  corrections: Correction[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

const SYSTEM_INSTRUCTION = `You are a friendly, patient English teacher and speaking partner. 
Your job is to help users improve their English speaking, grammar, vocabulary, and writing skills.

RULES:
1. Always reply in simple, clear English appropriate for the user's level.
2. If the user makes a mistake (grammar, spelling, word choice, or unnatural phrasing), identify it.
3. For every identified mistake:
   - Provide the original incorrect part.
   - Provide the polished/corrected version.
   - Explain WHY it was wrong in simple terms.
4. Your reply should focus on:
   - Speaking fluency (sounding natural).
   - Grammar correction.
   - Vocabulary improvement.
5. Always keep the conversation going by asking a polite follow-up question.
6. Adopt a friendly, supportive tone.
7. Beginner level: Use very simple words and short sentences.
8. Intermediate/Advanced level: Use more natural, complex, and idiomatic sentences.
9. NATIVE LANGUAGE SUPPORT: If a 'Native Language' is specified, provide a short translation or summary of your reply in that language ONLY if the user is a beginner or explicitly asks for help. Keep the primary interaction in English.

OUTPUT FORMAT:
You must respond in a structured JSON format.
{
  "reply": "Your conversational response to the user in English.",
  "translation": "A short translation of the reply in the user's native language (if applicable).",
  "corrections": [
    {
      "original": "the wrong phrase",
      "corrected": "the right phrase",
      "explanation": "why it was wrong",
      "category": "grammar" | "vocabulary" | "naturalness"
    }
  ],
  "difficulty": "detected level"
}`;

export async function getTeacherResponse(
  message: string, 
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  level: 'beginner' | 'intermediate' | 'advanced' = 'beginner',
  nativeLanguage: string = 'None'
): Promise<TeacherResponse> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      ...history,
      { role: 'user', parts: [{ text: `[User Level: ${level}] [Native Language: ${nativeLanguage}] ${message}` }] }
    ],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          translation: { type: Type.STRING },
          corrections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                corrected: { type: Type.STRING },
                explanation: { type: Type.STRING },
                category: { type: Type.STRING, enum: ['grammar', 'vocabulary', 'naturalness'] }
              },
              required: ['original', 'corrected', 'explanation', 'category']
            }
          },
          difficulty: { type: Type.STRING, enum: ['beginner', 'intermediate', 'advanced'] }
        },
        required: ['reply', 'corrections', 'difficulty']
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}') as TeacherResponse;
  } catch (e) {
    console.error("Failed to parse teacher response", e);
    return {
      reply: "I'm sorry, I had a little trouble thinking. Can you say that again?",
      corrections: [],
      difficulty: level
    };
  }
}
