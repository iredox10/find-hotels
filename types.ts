export interface Hotel {
  id: string;
  name: string;
  rating: string;
  price: string;
  description: string;
  address?: string;
  imageUrl?: string;
  requiresPrepayment: boolean;
  distance?: string;
}

export interface Room {
  id: string;
  name: string;
  price: number;
  capacity: number;
  amenities: string[];
  available: number;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
      reviewSnippets?: {
        reviewText: string;
        author: string;
      }[];
    }[];
  };
}

export interface SearchResult {
  text: string;
  hotels: Hotel[];
  groundingChunks: GroundingChunk[];
}

export type ViewState = 'SEARCH' | 'DETAILS' | 'BOOKING' | 'CONFIRMATION';