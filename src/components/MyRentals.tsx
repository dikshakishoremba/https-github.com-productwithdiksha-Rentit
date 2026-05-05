import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { Package, Clock, CheckCircle, XCircle, ShoppingBag, ArrowRight, Loader2, Star, MessageSquare } from 'lucide-react';
import { Rental, Listing } from '../types';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface MyRentalsProps {
  user: FirebaseUser | null;
  setView: (view: any) => void;
  onSelectListing: (id: string) => void;
  defaultTab?: 'rented' | 'lending';
}

export function MyRentals({ user, setView, onSelectListing, defaultTab = 'rented' }: MyRentalsProps) {
  const [rentalsIn, setRentalsIn] = useState<(Rental & { listing: Listing })[]>([]);
  const [rentalsOut, setRentalsOut] = useState<(Rental & { listing: Listing })[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'rented' | 'lending'>(defaultTab);

  useEffect(() => {
    if (user) {
      fetchRentals();
    }
  }, [user]);

  const fetchRentals = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const rentalsRef = collection(db, 'rentals');
      
      // Items I am renting ( renterId == user.uid )
      const qIn = query(rentalsRef, where('renterId', '==', user.uid));
      const snapIn = await getDocs(qIn);
      const dataIn = await Promise.all(snapIn.docs.map(async (d) => {
        const r = d.data() as Rental;
        const lSnap = await getDoc(doc(db, 'listings', r.listingId));
        return { id: d.id, ...r, listing: { id: lSnap.id, ...lSnap.data() } as Listing };
      }));
      setRentalsIn(dataIn);

      // Items I am lending ( ownerId == user.uid )
      const qOut = query(rentalsRef, where('ownerId', '==', user.uid));
      const snapOut = await getDocs(qOut);
      const dataOut = await Promise.all(snapOut.docs.map(async (d) => {
        const r = d.data() as Rental;
        const lSnap = await getDoc(doc(db, 'listings', r.listingId));
        return { id: d.id, ...r, listing: { id: lSnap.id, ...lSnap.data() } as Listing };
      }));
      setRentalsOut(dataOut);
    } catch (error) {
      console.error("Error fetching rentals:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateRentalStatus = async (rentalId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'rentals', rentalId), { status: newStatus });
      fetchRentals();
    } catch (error) {
       handleFirestoreError(error, OperationType.UPDATE, `rentals/${rentalId}`);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin h-10 w-10 text-indigo-600" /></div>;

  const currentRentals = activeTab === 'rented' ? rentalsIn : rentalsOut;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Manage Rentals</h1>
        <div className="bg-white border border-gray-100 p-1 rounded-2xl flex shadow-sm">
           <button 
            onClick={() => setActiveTab('rented')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'rented' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-indigo-600'}`}
           >
             Renting
           </button>
           <button 
            onClick={() => setActiveTab('lending')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'lending' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-indigo-600'}`}
           >
             Lending
           </button>
        </div>
      </div>

      <div className="space-y-4">
        {currentRentals.length > 0 ? (
          currentRentals.map(rental => (
            <div key={rental.id} className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6 hover:border-indigo-100 transition-all">
              <div 
                className="w-full md:w-32 aspect-square rounded-2xl overflow-hidden flex-shrink-0 cursor-pointer"
                onClick={() => onSelectListing(rental.listingId)}
              >
                <img src={rental.listing.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format'} className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 space-y-2 w-full">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 text-lg">{rental.listing.title}</h3>
                  <StatusBadge status={rental.status} />
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none">Dates</span>
                    <p className="text-sm font-bold text-gray-600">{new Date(rental.startDate?.toDate()).toLocaleDateString()} - {new Date(rental.endDate?.toDate()).toLocaleDateString()}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none">Total Payment</span>
                    <p className="text-sm font-bold text-indigo-600 font-mono">${rental.totalPrice}</p>
                  </div>
                   <div className="space-y-0.5 hidden md:block">
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest leading-none">{activeTab === 'rented' ? 'Owner' : 'Renter'} ID</span>
                    <p className="text-xs font-mono text-gray-400 truncate">{activeTab === 'rented' ? rental.ownerId : rental.renterId}</p>
                  </div>
                </div>
              </div>

              <div className="flex space-x-2 w-full md:w-auto">
                {activeTab === 'lending' && rental.status === 'pending' && (
                  <>
                    <button 
                      onClick={() => updateRentalStatus(rental.id, 'active')}
                      className="flex-1 bg-green-600 text-white p-3 rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center"
                    >
                      <CheckCircle className="h-5 w-5 mr-1" /> Approve
                    </button>
                    <button 
                      onClick={() => updateRentalStatus(rental.id, 'cancelled')}
                      className="flex-1 bg-gray-100 text-gray-600 p-3 rounded-xl font-bold hover:bg-gray-200 transition-all flex items-center justify-center"
                    >
                      <XCircle className="h-5 w-5 mr-1" /> Decline
                    </button>
                  </>
                )}
                {rental.status === 'active' && (
                  <button 
                    onClick={() => updateRentalStatus(rental.id, 'completed')}
                    className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center shadow-lg shadow-indigo-100"
                  >
                    Mark as Returned
                  </button>
                )}
                {rental.status === 'completed' && (
                  <button className="flex-1 bg-white border border-gray-200 text-gray-700 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 flex items-center justify-center">
                    <MessageSquare className="h-4 w-4 mr-2" /> Review
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="py-20 text-center space-y-6 bg-white rounded-3xl border border-dashed border-gray-200">
             <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-gray-300">
               <Package className="h-10 w-10" />
             </div>
             <div className="space-y-1">
               <h3 className="text-xl font-bold text-gray-900">No active {activeTab === 'rented' ? 'rentals' : 'items lending'}</h3>
               <p className="text-gray-500 max-w-xs mx-auto">Items you {activeTab === 'rented' ? 'rent from others' : 'list for rent'} will appear here.</p>
             </div>
             <button 
               onClick={() => setView('home')}
               className="bg-indigo-600 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-indigo-100 hover:scale-105 transition-all"
             >
               Start Browsing
             </button>
          </div>
        )}
      </div>

      {activeTab === 'lending' && (
        <div className="bg-gray-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
          <div className="space-y-1">
            <h3 className="text-xl font-bold">Earn more rewards</h3>
            <p className="text-indigo-300 text-sm italic">You've successfully completed {rentalsOut.filter(r => r.status === 'completed').length} rentals this month!</p>
          </div>
          <button className="bg-white text-indigo-900 px-6 py-2 rounded-full font-black text-xs uppercase tracking-widest shadow-xl">
            View Analytics
          </button>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    active: 'bg-blue-100 text-blue-700 border-blue-200',
    completed: 'bg-green-100 text-green-700 border-green-200',
    cancelled: 'bg-red-100 text-red-700 border-red-200',
  };
  
  return (
    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md border ${styles[status as keyof typeof styles]}`}>
      {status}
    </span>
  );
}
