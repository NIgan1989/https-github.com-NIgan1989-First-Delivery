
import { Equipment } from "../types";

/**
 * Generates an AI advice summary for a piece of equipment.
 * Uses the Vercel Serverless Function /api/generate-advice to hide API keys.
 */
export const generateEquipmentAdvice = async (equipment: Equipment): Promise<string> => {
  try {
    const response = await fetch('/api/generate-advice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ equipment }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error("AI Service Error:", errorData);
        if (response.status === 500 && errorData.error === 'Server API key is not configured') {
            return "API ключ не настроен (Server)";
        }
        return "Ошибка сервиса AI";
    }

    const data = await response.json();
    return data.advice || "Информация недоступна.";
  } catch (error) {
    console.error("Network Error calling AI API:", error);
    return "Не удалось связаться с AI.";
  }
};
