import { GoogleGenAI } from "@google/genai";
import { Hotel, SearchResult, GroundingChunk } from '../types';

const apiKey = process.env.API_KEY;
// Check if API key is available, if not, we can't initialize properly but we'll handle it in the UI
const ai = new GoogleGenAI({ apiKey: apiKey || 'DUMMY_KEY_FOR_BUILD' });

export const searchHotelsWithGemini = async (
  query: string,
  location?: { lat: number; lng: number }
): Promise<SearchResult> => {
  if (!apiKey) throw new Error("API Key missing");

  const modelId = 'gemini-2.5-flash';
  
  // Construct a prompt that encourages structured parsing capabilities
  const prompt = `
    I am a user looking for hotels. 
    Query: "${query}".
    ${location ? `My current location is Latitude: ${location.lat}, Longitude: ${location.lng}.` : ''}
    
    Please use Google Maps to find relevant hotels.
    
    After your natural language summary, I need you to list the top 3-5 specific hotels found in a strictly formatted block for my app to parse.
    
    Use this format for the parseable block:
    ---HOTEL_START---
    Name: [Hotel Name]
    Address: [Full Exact Address from Google Maps]
    Rating: [Rating eg 4.5]
    Price: [Approx Price String in Nigerian Naira (NGN) e.g. ₦150,000/night]
    Description: [Short description 1 sentence]
    Prepayment: [true/false - guess based on "luxury" vs "motel" or random if unknown]
    Distance: [Approximate driving/walking distance from my location if known, e.g. "2.5 km"]
    ---HOTEL_END---
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }, { googleSearch: {} }],
        toolConfig: location ? {
          retrievalConfig: {
            latLng: {
              latitude: location.lat,
              longitude: location.lng
            }
          }
        } : undefined
      }
    });

    const text = response.text || "No results found.";
    const groundingChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[]) || [];

    const hotels: Hotel[] = [];
    const hotelRegex = /---HOTEL_START---([\s\S]*?)---HOTEL_END---/g;
    let match;

    while ((match = hotelRegex.exec(text)) !== null) {
      const block = match[1];
      const name = block.match(/Name:\s*(.*)/)?.[1]?.trim() || "Unknown Hotel";
      const address = block.match(/Address:\s*(.*)/)?.[1]?.trim();
      const rating = block.match(/Rating:\s*(.*)/)?.[1]?.trim() || "N/A";
      const price = block.match(/Price:\s*(.*)/)?.[1]?.trim() || "Check availability";
      const description = block.match(/Description:\s*(.*)/)?.[1]?.trim() || "";
      const prepaymentStr = block.match(/Prepayment:\s*(.*)/)?.[1]?.trim();
      const requiresPrepayment = prepaymentStr === 'true';
      const distance = block.match(/Distance:\s*(.*)/)?.[1]?.trim();

      hotels.push({
        id: crypto.randomUUID(),
        name,
        address,
        rating,
        price,
        description,
        requiresPrepayment,
        distance,
        imageUrl: `https://picsum.photos/seed/${encodeURIComponent(name)}/400/300`
      });
    }

    // Clean the text for display (remove the parsing blocks)
    const cleanText = text.replace(/---HOTEL_START---[\s\S]*?---HOTEL_END---/g, '').trim();

    return {
      text: cleanText,
      hotels,
      groundingChunks
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const generateRoomDetails = async (hotelName: string): Promise<any[]> => {
   // Simulating room data generation since Maps doesn't usually give granular real-time inventory via this API
   // Prices are now in NGN (approximate exchange rate or local pricing simulation)
   return [
    {
        id: '1',
        name: 'Standard King',
        price: 85000,
        capacity: 2,
        amenities: ['Free Wi-Fi', 'TV', 'Air Conditioning'],
        available: 5
    },
    {
        id: '2',
        name: 'Deluxe Suite',
        price: 145000,
        capacity: 4,
        amenities: ['Ocean View', 'Mini Bar', 'Jacuzzi', 'Breakfast Included'],
        available: 2
    },
    {
        id: '3',
        name: 'Executive Room',
        price: 210000,
        capacity: 2,
        amenities: ['City View', 'Workspace', 'Lounge Access'],
        available: 3
    }
   ];
};