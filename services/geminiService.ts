
import { Equipment } from "../types";

/**
 * Generates an AI advice summary for a piece of equipment.
 * Uses the Vercel Serverless Function /api/generate-advice to hide API keys.
 * Includes a fallback mock for demonstration purposes if API fails.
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
        // Fallback/Demo mode if API key is missing or fails
        console.warn("AI API unavailable, using demo response.");
        return generateMockAdvice(equipment);
    }

    const data = await response.json();
    return data.advice || generateMockAdvice(equipment);
  } catch (error) {
    console.error("Network Error calling AI API, using demo:", error);
    return generateMockAdvice(equipment);
  }
};

// Helper to generate realistic-looking AI advice without an API key
const generateMockAdvice = (equipment: Equipment): string => {
    const benefits = [
        "отличается высокой производительностью и экономичностью расхода топлива.",
        "идеально подходит для работы в стесненных городских условиях.",
        "обеспечивает максимальную безопасность оператора и точность выполнения задач.",
        "является лидером в своем классе по соотношению цена/качество.",
        "позволяет сократить время выполнения работ на 20% благодаря современной гидравлике."
    ];
    const randomBenefit = benefits[Math.floor(Math.random() * benefits.length)];
    return `💡 Демо-анализ: ${equipment.name} ${randomBenefit} Рекомендуется для ваших текущих задач. (Настройте API ключ для реального AI)`;
};
