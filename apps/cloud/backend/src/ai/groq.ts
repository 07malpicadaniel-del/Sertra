import { Groq } from 'groq-sdk';
import dotenv from 'dotenv';

dotenv.config();

// Inicializamos el cliente de Groq
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Función principal para comunicarnos con Sergi
 */
export const askSergi = async (systemPrompt: string, userMessage: string) => {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userMessage,
        }
      ],
      model: "openai/gpt-oss-20b",
      temperature: 0, // 0 para respuestas lógicas y estructuradas (JSON/Intenciones)
      max_completion_tokens: 1024,
      top_p: 1,
      stream: false, // Por ahora sin stream para facilitar el parseo de JSON en el backend
    });

    return chatCompletion.choices[0]?.message?.content || '';
  } catch (error) {
    console.error("Error en la conexión con Groq:", error);
    throw new Error("Sergi no está disponible en este momento.");
  }
};