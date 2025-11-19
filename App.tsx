import React, { useState, useEffect, useCallback } from 'react';
import { Hotel, SearchResult, ViewState, Room } from './types';
import { searchHotelsWithGemini, generateRoomDetails } from './services/geminiService';
import { 
  MapPin, SearchIcon, Navigation, Star, Wifi, 
  CreditCard, ArrowLeft, CheckCircle 
} from './components/Icons';
import { GroundingSources } from './components/GroundingSources';

function App() {
  // State
  const [view, setView] = useState<ViewState>('SEARCH');
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  
  // Booking State
  const [bookingStep, setBookingStep] = useState<'DETAILS' | 'PAYMENT' | 'SUCCESS'>('DETAILS');
  const [processingPayment, setProcessingPayment] = useState(false);
  
  // Guest Info
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  // 1. Get User Location on Mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => console.log("Location permission denied or error:", error)
      );
    }
  }, []);

  // 2. Handle Search
  const handleSearch = useCallback(async () => {
    if (!query.trim() && !location) return;
    
    setLoading(true);
    setResult(null);
    
    try {
      const searchRes = await searchHotelsWithGemini(query || "hotels near me", location);
      setResult(searchRes);
    } catch (e) {
      console.error(e);
      alert("Something went wrong searching for hotels. Please check your API key.");
    } finally {
      setLoading(false);
    }
  }, [query, location]);

  const handleUseMyLocation = () => {
    if (location) {
        setQuery("Best hotels near me");
        // Trigger search in effect or manually
        // We'll just update query visually and let user tap search, or trigger immediately:
        searchHotelsWithGemini("Best hotels near me", location)
            .then(setResult)
            .catch(console.error);
    } else {
        alert("Location access needed.");
    }
  };

  // 3. View Hotel Details
  const handleViewHotel = async (hotel: Hotel) => {
    setSelectedHotel(hotel);
    setLoading(true);
    // Simulate fetching rooms
    const fetchedRooms = await generateRoomDetails(hotel.name);
    setRooms(fetchedRooms);
    setLoading(false);
    setView('DETAILS');
    setBookingStep('DETAILS');
  };

  // 4. Start Booking
  const handleBookRoom = (room: Room) => {
    setSelectedRoom(room);
    setView('BOOKING');
    setBookingStep('DETAILS');
  };

  // 5. Process Payment / Booking
  const handleConfirmBooking = () => {
    if (!guestName || !guestEmail) {
      alert("Please fill in your details.");
      return;
    }

    if (selectedHotel?.requiresPrepayment) {
      setBookingStep('PAYMENT');
    } else {
      finalizeBooking();
    }
  };

  const handlePaymentSubmit = () => {
    setProcessingPayment(true);
    setTimeout(() => {
      setProcessingPayment(false);
      finalizeBooking();
    }, 2000);
  };

  const finalizeBooking = () => {
    setBookingStep('SUCCESS');
  };

  const resetApp = () => {
    setView('SEARCH');
    setResult(null);
    setQuery('');
    setBookingStep('DETAILS');
  };

  // --- RENDER HELPERS ---

  const renderSearch = () => (
    <div className="max-w-md mx-auto w-full pb-20">
      {/* Header */}
      <div className="bg-primary p-6 text-white rounded-b-3xl shadow-lg mb-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold tracking-tight">StayNear AI</h1>
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm font-bold">
            U
          </div>
        </div>
        <h2 className="text-3xl font-light mb-4">Find your perfect<br/><span className="font-bold">Stay tonight.</span></h2>
        
        {/* Search Bar */}
        <div className="relative">
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Where to next?"
            className="w-full p-4 pl-12 rounded-xl text-slate-900 shadow-xl focus:outline-none focus:ring-2 focus:ring-secondary"
          />
          <SearchIcon className="absolute left-4 top-4 text-slate-400" />
          <button 
            onClick={handleSearch}
            disabled={loading}
            className="absolute right-2 top-2 bg-secondary text-white p-2 rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50"
          >
            {loading ? <span className="animate-spin block w-5 h-5 border-2 border-white border-t-transparent rounded-full"/> : <Navigation />}
          </button>
        </div>
        
        {location && (
           <button onClick={handleUseMyLocation} className="mt-3 text-xs flex items-center text-white/80 hover:text-white">
             <MapPin className="w-3 h-3 mr-1" /> Use my location
           </button>
        )}
      </div>

      {/* Results */}
      <div className="px-4 space-y-6">
        {result && (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                <div className="prose prose-sm text-slate-600 mb-4 line-clamp-4">
                  {/* We just show the first paragraph of the natural language response */}
                  {result.text.split('\n')[0]}
                </div>
                <GroundingSources chunks={result.groundingChunks} />
            </div>
        )}

        {/* Hotel Cards */}
        <div className="space-y-4">
            {result?.hotels.map(hotel => (
                <div key={hotel.id} className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="h-32 bg-slate-200 relative">
                        <img src={hotel.imageUrl} alt={hotel.name} className="w-full h-full object-cover" />
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold flex items-center text-slate-800">
                            <Star className="w-3 h-3 text-yellow-500 mr-1" fill />
                            {hotel.rating}
                        </div>
                        {hotel.distance && hotel.distance !== 'N/A' && (
                            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur px-2 py-1 rounded-lg text-xs text-white flex items-center">
                                <Navigation className="w-3 h-3 mr-1" />
                                {hotel.distance}
                            </div>
                        )}
                    </div>
                    <div className="p-4">
                        <div className="flex justify-between items-start mb-1">
                            <h3 className="font-bold text-lg text-slate-800 leading-tight">{hotel.name}</h3>
                        </div>
                        {hotel.address && (
                            <div className="flex items-start text-xs text-slate-400 mb-2">
                                <MapPin className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                                <span className="line-clamp-1">{hotel.address}</span>
                            </div>
                        )}
                        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{hotel.description}</p>
                        <div className="flex justify-between items-center">
                            <span className="text-primary font-bold">{hotel.price}</span>
                            <button 
                                onClick={() => handleViewHotel(hotel)}
                                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800"
                            >
                                View
                            </button>
                        </div>
                    </div>
                </div>
            ))}
            
            {!loading && result?.hotels.length === 0 && query && (
                 <div className="text-center text-slate-400 py-10">
                    <p>No hotels parsed. Try a broader search.</p>
                 </div>
            )}
        </div>
      </div>
    </div>
  );

  const renderDetails = () => {
    if (!selectedHotel) return null;

    return (
      <div className="min-h-screen bg-white pb-24">
        <div className="relative h-64">
          <img src={selectedHotel.imageUrl} className="w-full h-full object-cover" alt="Hotel" />
          <button 
            onClick={() => setView('SEARCH')}
            className="absolute top-4 left-4 bg-white/50 backdrop-blur p-2 rounded-full hover:bg-white text-slate-800"
          >
            <ArrowLeft />
          </button>
        </div>
        
        <div className="px-6 py-6 -mt-6 bg-white rounded-t-3xl relative z-10">
          <div className="flex justify-between items-center mb-2">
             <h2 className="text-2xl font-bold text-slate-900 w-3/4">{selectedHotel.name}</h2>
             <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
               {selectedHotel.rating}
             </div>
          </div>

          {selectedHotel.address && (
            <div className="flex items-start text-sm text-slate-500 mb-4">
                <MapPin className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                <span>{selectedHotel.address}</span>
            </div>
          )}
          
          <p className="text-slate-500 text-sm mb-6 leading-relaxed border-t border-slate-100 pt-4">{selectedHotel.description}</p>

          {/* Amenities Mockup */}
          <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
            {selectedHotel.distance && selectedHotel.distance !== 'N/A' && (
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-slate-100 whitespace-nowrap text-sm text-slate-600">
                    <Navigation className="w-4 h-4" /> {selectedHotel.distance}
                </div>
            )}
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-slate-100 whitespace-nowrap text-sm text-slate-600">
                <Wifi className="w-4 h-4" /> Free Wifi
            </div>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-slate-100 whitespace-nowrap text-sm text-slate-600">
                <CheckCircle className="w-4 h-4" /> Verified
            </div>
          </div>

          <h3 className="font-bold text-lg mb-4">Available Rooms</h3>
          <div className="space-y-3">
             {rooms.map(room => (
                <div key={room.id} className="border border-slate-200 rounded-xl p-4 flex justify-between items-center">
                    <div>
                        <h4 className="font-medium text-slate-800">{room.name}</h4>
                        <p className="text-xs text-slate-500 mb-1">Max {room.capacity} guests</p>
                        <p className="text-sm font-bold text-primary">₦{room.price.toLocaleString()}/night</p>
                    </div>
                    <button 
                      onClick={() => handleBookRoom(room)}
                      className="bg-primary/10 text-primary px-4 py-2 rounded-lg font-medium text-sm hover:bg-primary hover:text-white transition-all"
                    >
                      Select
                    </button>
                </div>
             ))}
          </div>
          
          <div className="mt-8 p-4 bg-yellow-50 border border-yellow-100 rounded-xl text-sm text-yellow-800">
             <strong>Booking Policy:</strong> {selectedHotel.requiresPrepayment ? "Prepayment required to secure room." : "No prepayment needed. Pay at property."}
          </div>
        </div>
      </div>
    );
  };

  const renderBooking = () => {
     if (!selectedRoom || !selectedHotel) return null;
     
     if (bookingStep === 'SUCCESS') {
         return (
             <div className="min-h-screen flex flex-col items-center justify-center bg-surface p-6 text-center">
                 <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-6">
                     <CheckCircle className="w-10 h-10" />
                 </div>
                 <h2 className="text-2xl font-bold text-slate-900 mb-2">Booking Confirmed!</h2>
                 <p className="text-slate-600 mb-8 max-w-xs">
                    You have successfully booked the {selectedRoom.name} at {selectedHotel.name}.
                 </p>
                 <button onClick={resetApp} className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold">
                    Find Another Hotel
                 </button>
             </div>
         );
     }

     if (bookingStep === 'PAYMENT') {
         return (
             <div className="min-h-screen bg-white p-6">
                 <div className="flex items-center mb-6">
                    <button onClick={() => setBookingStep('DETAILS')} className="mr-4 text-slate-500"><ArrowLeft /></button>
                    <h2 className="text-xl font-bold">Payment</h2>
                 </div>
                 
                 <div className="bg-slate-50 p-4 rounded-xl mb-6 border border-slate-100">
                    <p className="text-sm text-slate-500 mb-1">Total Amount</p>
                    <p className="text-3xl font-bold text-slate-900">₦{selectedRoom.price.toLocaleString()}</p>
                 </div>

                 <div className="space-y-4 mb-8">
                    <label className="block">
                        <span className="text-sm font-medium text-slate-700">Card Number</span>
                        <div className="relative mt-1">
                            <input type="text" placeholder="0000 0000 0000 0000" className="w-full p-3 bg-white border border-slate-200 rounded-xl" />
                            <CreditCard className="absolute right-3 top-3 text-slate-400" />
                        </div>
                    </label>
                    <div className="flex gap-4">
                        <label className="block flex-1">
                            <span className="text-sm font-medium text-slate-700">Expiry</span>
                            <input type="text" placeholder="MM/YY" className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl" />
                        </label>
                        <label className="block flex-1">
                            <span className="text-sm font-medium text-slate-700">CVC</span>
                            <input type="text" placeholder="123" className="w-full mt-1 p-3 bg-white border border-slate-200 rounded-xl" />
                        </label>
                    </div>
                 </div>

                 <button 
                    onClick={handlePaymentSubmit}
                    disabled={processingPayment}
                    className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold shadow-lg flex justify-center items-center"
                 >
                    {processingPayment ? <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"/> : `Pay ₦${selectedRoom.price.toLocaleString()}`}
                 </button>
             </div>
         )
     }

     return (
        <div className="min-h-screen bg-white flex flex-col">
            <div className="flex-1 p-6">
                 <div className="flex items-center mb-6">
                    <button onClick={() => setView('DETAILS')} className="mr-4 text-slate-500"><ArrowLeft /></button>
                    <h2 className="text-xl font-bold">Confirm Booking</h2>
                 </div>

                 <div className="flex gap-4 mb-6">
                    <img src={selectedHotel.imageUrl} className="w-20 h-20 rounded-lg object-cover" alt="Thumbnail" />
                    <div>
                        <h3 className="font-bold text-slate-900">{selectedHotel.name}</h3>
                        <p className="text-sm text-slate-500">{selectedRoom.name}</p>
                        <div className="flex items-center mt-1 text-xs text-slate-400">
                            <Star className="w-3 h-3 text-yellow-500 mr-1" fill /> {selectedHotel.rating}
                        </div>
                    </div>
                 </div>

                 <div className="space-y-4">
                     <h4 className="font-medium text-slate-900">Guest Information</h4>
                     <input 
                        type="text" 
                        value={guestName}
                        onChange={e => setGuestName(e.target.value)}
                        placeholder="Full Name" 
                        className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary" 
                     />
                     <input 
                        type="email" 
                        value={guestEmail}
                        onChange={e => setGuestEmail(e.target.value)}
                        placeholder="Email Address" 
                        className="w-full p-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary" 
                     />
                 </div>
            </div>

            <div className="p-6 border-t border-slate-100">
                 <div className="flex justify-between items-center mb-4">
                     <span className="text-slate-500">Total</span>
                     <span className="text-xl font-bold text-slate-900">₦{selectedRoom.price.toLocaleString()}</span>
                 </div>
                 <button 
                    onClick={handleConfirmBooking}
                    className="w-full bg-primary text-white py-4 rounded-xl font-bold shadow-lg shadow-primary/30 hover:bg-indigo-700 transition-colors"
                 >
                    {selectedHotel.requiresPrepayment ? "Continue to Payment" : "Confirm Booking"}
                 </button>
                 {!selectedHotel.requiresPrepayment && (
                     <p className="text-center text-xs text-slate-400 mt-3">No upfront payment required.</p>
                 )}
            </div>
        </div>
     );
  };

  return (
    <div className="max-w-lg mx-auto bg-surface min-h-screen shadow-2xl overflow-hidden relative">
      {view === 'SEARCH' && renderSearch()}
      {view === 'DETAILS' && renderDetails()}
      {view === 'BOOKING' && renderBooking()}
    </div>
  );
}

export default App;