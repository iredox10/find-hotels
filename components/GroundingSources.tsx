import React from 'react';
import { GroundingChunk } from '../types';
import { MapPin } from './Icons';

interface Props {
  chunks: GroundingChunk[];
}

export const GroundingSources: React.FC<Props> = ({ chunks }) => {
  if (!chunks || chunks.length === 0) return null;

  // Filter out chunks that have valid URIs
  const sources = chunks.filter(c => (c.web?.uri || c.maps?.uri));

  if (sources.length === 0) return null;

  return (
    <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm">
      <h4 className="font-semibold text-slate-600 mb-2 text-xs uppercase tracking-wider">Sources & Map Data</h4>
      <div className="flex flex-wrap gap-2">
        {sources.map((chunk, i) => {
          const isMap = !!chunk.maps;
          const title = isMap ? chunk.maps?.title : chunk.web?.title;
          const uri = isMap ? chunk.maps?.uri : chunk.web?.uri;
          
          if (!title || !uri) return null;

          return (
            <a 
              key={i} 
              href={uri} 
              target="_blank" 
              rel="noopener noreferrer"
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                isMap 
                ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
              }`}
            >
              {isMap && <MapPin className="w-3 h-3 mr-1" />}
              {title}
            </a>
          );
        })}
      </div>
      <p className="text-xs text-slate-400 mt-2">Information provided by Google Grounding (Maps & Search)</p>
    </div>
  );
};
