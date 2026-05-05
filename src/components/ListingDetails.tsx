import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc, addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { ArrowLeft, User as UserIcon, Calendar, Info, ShieldCheck, MapPin, Star, MessageCircle, CreditCard, Loader2, Award, AlertTriangle } from 'lucide-react';
import { Listing, UserProfile } from '../types';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface ListingDetailsProps {
  id: string;
  onBack: () => void;
  user: FirebaseUser | null;
}

export function ListingDetails({ id, onBack, user }: ListingDetailsProps) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [owner, setOwner] = useState<UserProfile | null>(null);
  const [renterProfile, setRenterProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [days, setDays] = useState(1);

  useEffect(() => {
    fetchListingDetails();
    if (user) {
      fetchRenterProfile();
    }
  }, [id, user]);

  const fetchRenterProfile = async () => {
    if (!user) return;
    try {
      const renterRef = doc(db, 'users', user.uid);
      const renterSnap = await getDoc(renterRef);
      if (renterSnap.exists()) {
        setRenterProfile({ uid: renterSnap.id, ...renterSnap.data() } as UserProfile);
      }
    } catch (error) {
      console.error("Error fetching renter profile:", error);
    }
  };

  const fetchListingDetails = async () => {
    setLoading(true);
    try {
      const listingRef = doc(db, 'listings', id);
      const listingSnap = await getDoc(listingRef);
      if (listingSnap.exists()) {
        const data = { id: listingSnap.id, ...listingSnap.data() } as Listing;
        setListing(data);
        
        // Fetch owner info
        const ownerRef = doc(db, 'users', data.ownerId);
        const ownerSnap = await getDoc(ownerRef);
        if (ownerSnap.exists()) {
          setOwner({ uid: ownerSnap.id, ...ownerSnap.data() } as UserProfile);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `listings/${id}`);
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async () => {
    if (!user) {
      alert("Please sign in to book.");
      return;
    }
    if (!listing) return;
    
    // Tier 1 restriction for Novices
    if (listing.tier === 1 && renterProfile?.userLevel === 'Novice') {
      alert("This is a Tier 1 high-value item. To maintain safety for our community, these items are only available to users with a 'Level Intermediate' status or higher. Please visit your profile to increase your Trust Score through verification and unlock premium rentals!");
      return;
    }

    setBookingLoading(true);
    try {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(startDate.getDate() + days);

      const rentalDoc = await addDoc(collection(db, 'rentals'), {
        listingId: listing.id,
        renterId: user.uid,
        ownerId: listing.ownerId,
        startDate: Timestamp.fromDate(startDate),
        endDate: Timestamp.fromDate(endDate),
        totalPrice: listing.pricePerDay * days,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // Create notification for the owner
      await addDoc(collection(db, 'notifications'), {
        recipientId: listing.ownerId,
        type: 'new_rental_request',
        title: 'New Rental Request',
        message: `${user.displayName} requested to rent "${listing.title}" for ${days} days.`,
        data: {
          rentalId: rentalDoc.id,
          listingId: listing.id,
          listingTitle: listing.title,
          renterId: user.uid,
          renterName: user.displayName,
          totalPrice: listing.pricePerDay * days,
        },
        read: false,
        viewed: false,
        createdAt: serverTimestamp(),
      });

      alert("Booking request sent! The owner will be notified.");
      onBack();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'rentals');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
    </div>
  );

  if (!listing) return <div>Listing not found.</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      <button onClick={onBack} className="flex items-center text-gray-500 hover:text-indigo-600 transition-colors font-medium">
        <ArrowLeft className="h-5 w-5 mr-2" />
        Back to search
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left: Images and Info */}
        <div className="lg:col-span-2 space-y-8">
          <div className="aspect-[16/10] bg-gray-100 rounded-3xl overflow-hidden shadow-sm border border-gray-100">
            <img 
              src={listing.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format'} 
              className="w-full h-full object-cover" 
              alt={listing.title} 
            />
          </div>

          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <span className="text-xs font-black text-indigo-600 uppercase tracking-widest px-3 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                  {listing.category}
                </span>
                <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">{listing.title}</h1>
                <div className="flex items-center text-gray-500 font-medium">
                  <MapPin className="h-4 w-4 mr-1 text-indigo-500" />
                  {listing.location}
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Description</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{listing.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-100">
              <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <ShieldCheck className="h-6 w-6 text-green-600 flex-shrink-0" />
                <div className="space-y-1">
                  <h4 className="font-bold text-gray-900">Lender Guarantee</h4>
                  <p className="text-xs text-gray-500">Every rental is protected by our $10,000 policy.</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <Info className="h-6 w-6 text-indigo-600 flex-shrink-0" />
                <div className="space-y-1">
                  <h4 className="font-bold text-gray-900">Verified Item</h4>
                  <p className="text-xs text-gray-500">This listing has passed our automated Trust Score check.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Booking and Owner */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl p-8 border border-indigo-100 shadow-xl shadow-indigo-100/50 sticky top-24 space-y-8">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-black text-indigo-600 font-mono">${listing.pricePerDay}</span>
                <span className="text-gray-400 font-medium ml-1">/ day</span>
              </div>
              <div className="flex items-center text-amber-500 font-bold font-mono">
                <Star className="h-4 w-4 fill-current mr-1" />
                4.9
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Duration</label>
                <div className="flex items-center bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                  <input 
                    type="number" 
                    min="1" 
                    className="bg-transparent border-none focus:ring-0 w-full font-mono font-bold"
                    value={days}
                    onChange={(e) => setDays(Math.max(1, parseInt(e.target.value) || 1))}
                  />
                  <span className="text-gray-400 font-bold ml-2">days</span>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl border border-dashed border-gray-200">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500">${listing.pricePerDay} x {days} days</span>
                  <span className="font-mono font-bold text-gray-900">${listing.pricePerDay * days}</span>
                </div>
                <div className="flex justify-between text-sm mb-4">
                  <span className="text-gray-500">Insurance fee</span>
                  <span className="font-mono font-bold text-gray-900">${Math.round(listing.pricePerDay * days * 0.1)}</span>
                </div>
                <div className="flex justify-between items-center text-lg pt-2 border-t border-gray-200">
                  <span className="font-bold text-gray-900">Total</span>
                  <span className="font-black text-indigo-600 font-mono">${Math.round(listing.pricePerDay * days * 1.1)}</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleBook}
              disabled={bookingLoading || listing.ownerId === user?.uid || (listing.tier === 1 && renterProfile?.userLevel === 'Novice')}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 shadow-lg shadow-indigo-100"
            >
              {bookingLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : (
                <>
                  <CreditCard className="h-5 w-5" />
                  <span>Request Rental</span>
                </>
              )}
            </button>
            
            {listing.ownerId === user?.uid && (
              <p className="text-xs text-center text-amber-600 font-medium italic">You cannot rent your own item.</p>
            )}

            {listing.tier === 1 && renterProfile?.userLevel === 'Novice' && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-red-900 uppercase tracking-widest leading-none">Restriction</p>
                  <p className="text-[10px] text-red-700 font-medium">This is a Tier 1 high-value item. To ensure maximum safety, it requires Level Intermediate status or higher. Visit your profile to increase your Trust Score and unlock this item!</p>
                </div>
              </div>
            )}
          </div>

          {/* Owner Box */}
          {owner && (
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <img src={owner.photoURL} alt={owner.displayName} className="h-12 w-12 rounded-full border-2 border-indigo-50" />
                <div>
                  <h4 className="font-bold text-gray-900 leading-none">{owner.displayName}</h4>
                  <div className="flex items-center text-xs text-indigo-600 font-bold mt-1">
                    <Award className="h-3 w-3 mr-1" />
                    Trust Score: {owner.trustScore}
                  </div>
                </div>
              </div>
              <button className="p-2 bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition-all">
                <MessageCircle className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
