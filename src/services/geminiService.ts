import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface PriceSuggestion {
  price: number;
  reasoning: string;
}

export async function getPriceRecommendation(productName: string, originalCost: number): Promise<PriceSuggestion> {
  const defaultSuggestion = { 
    price: Math.round(originalCost * 0.05), 
    reasoning: "Suggested based on standard 5% of MSRP for short-term rentals." 
  };

  if (!process.env.GEMINI_API_KEY) {
    return defaultSuggestion;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Act as a pricing expert for a peer-to-peer rental marketplace. 
      A user wants to rent out their '${productName}' which originally cost $${originalCost}.
      Recommend a fair daily rental price in USD and provide a one-sentence reasoning.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            price: { type: Type.NUMBER, description: "The daily rental price in USD" },
            reasoning: { type: Type.STRING, description: "Brief explanation of the suggested price" }
          },
          required: ["price", "reasoning"]
        }
      }
    });
    
    const text = response.text || "";
    try {
      return JSON.parse(text) as PriceSuggestion;
    } catch {
      return defaultSuggestion;
    }
  } catch (error) {
    console.error("Gemini pricing error:", error);
    return defaultSuggestion;
  }
}
