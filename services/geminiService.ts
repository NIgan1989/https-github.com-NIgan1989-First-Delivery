
import { GoogleGenAI } from "@google/genai";
import { Equipment } from "../types";

/**
 * Generates an AI advice summary for a piece of equipment using Gemini.
 * Adheres to @google/genai coding guidelines.
 */
export const generateEquipmentAdvice = async (equipment: Equipment): Promise<string> => {
  try {
    // Initializing the AI client strictly using process.env.API_KEY directly as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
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
