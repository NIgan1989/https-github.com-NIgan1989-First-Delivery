
import { GoogleGenAI } from "@google/genai";
import { Equipment } from "../types";

/**
 * Generates an AI advice summary for a piece of equipment.
 * Supports both Google Gemini and OpenAI based on the API key format.
 */
export const generateEquipmentAdvice = async (equipment: Equipment): Promise<string> => {
  const apiKey = process.env.API_KEY;

  if (!apiKey) return "API ключ не настроен.";

  // --- OpenAI Logic (if key starts with 'sk-') ---
  if (apiKey.startsWith('sk-')) {
     try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    {
                        role: "system",
                        content: "Ты эксперт по строительной и логистической технике. Отвечай кратко, профессионально и по делу."
                    },
                    {
                        role: "user",
                        content: `Дай краткое (максимум 2 предложения) экспертное заключение на русском языке о преимуществах использования этой техники:
                        Название: ${equipment.name}
                        Тип: ${equipment.type}
                        Описание: ${equipment.description}`
                    }
                ],
                max_tokens: 150
            })
        });

        const data = await response.json();
        
        if (data.error) {
            console.error("OpenAI API Error:", data.error);
            return "Ошибка сервиса AI.";
        }

        return data.choices?.[0]?.message?.content?.trim() || "Информация недоступна.";
     } catch (error) {
         console.error("OpenAI Network Error:", error);
         return "Не удалось связаться с AI.";
     }
  }

  // --- Google Gemini Logic (Default) ---
  try {
    // Initializing the AI client strictly using process.env.API_KEY directly as per guidelines
    const ai = new GoogleGenAI({ apiKey: apiKey });
    
    const prompt = `
      Ты эксперт по строительной и логистической технике.
      Дай краткое (максимум 2 предложения) экспертное заключение на русском языке о преимуществах использования этой техники:
      Название: ${equipment.name}
      Тип: ${equipment.type}
      Описание: ${equipment.description}
    `;

    // Using ai.models.generateContent with appropriate model and contents
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    // Accessing the .text property directly as it is not a method
    return response.text?.trim() || "Информация недоступна.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Не удалось получить совет ИИ.";
  }
};
