
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { equipment } = req.body;

  if (!equipment) {
    return res.status(400).json({ error: 'Equipment data is required' });
  }

  // Try to find ANY valid API key in environment variables
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_GATEWAY_API_KEY || process.env.API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Server API key is not configured' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo", // Use a cheaper model for speed/cost
        messages: [
          {
            role: "system",
            content: "Ты эксперт по строительной и логистической технике. Отвечай кратко (1-2 предложения), профессионально и продающе. Твоя цель - подчеркнуть выгоду аренды."
          },
          {
            role: "user",
            content: `Дай краткое экспертное заключение на русском языке о преимуществах этой техники:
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
        return res.status(500).json({ error: 'AI Service Error: ' + data.error.message });
    }

    const advice = data.choices?.[0]?.message?.content?.trim() || "Информация недоступна.";
    return res.status(200).json({ advice });

  } catch (error: any) {
    console.error("AI Request Error:", error);
    return res.status(500).json({ error: 'Failed to generate advice' });
  }
}
