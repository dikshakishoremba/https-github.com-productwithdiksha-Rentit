import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { Search, MapPin, Star, Filter, ShieldCheck, Zap, ArrowDownWideNarrow } from 'lucide-react';
import { Listing, CATEGORIES } from '../types';
import { handleFirestoreError, OperationType } from '../lib/error-handler';
import { motion } from 'motion/react';

interface HomeProps {
  onSelectListing: (id: string) => void;
}

export function Home({ onSelectListing }: HomeProps) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [sortBy, setSortBy] = useState<'newest' | 'price-low' | 'price-high'>('newest');

  useEffect(() => {
    fetchListings();
  }, [selectedCategory, sortBy]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const listingsRef = collection(db, 'listings');
      
      let orderByField = 'createdAt';
      let orderDir: 'asc' | 'desc' = 'desc';

      if (sortBy === 'price-low') {
        orderByField = 'pricePerDay';
        orderDir = 'asc';
      } else if (sortBy === 'price-high') {
        orderByField = 'pricePerDay';
        orderDir = 'desc';
      }

      let q = query(
        listingsRef, 
        where('status', '==', 'active'), 
        orderBy(orderByField, orderDir), 
        limit(40)
      );
      
      if (selectedCategory) {
        q = query(
          listingsRef, 
          where('status', '==', 'active'), 
          where('category', '==', selectedCategory), 
          orderBy(orderByField, orderDir), 
          limit(40)
        );
      }

      const querySnapshot = await getDocs(q);
      const fetchedListings: Listing[] = [];
      querySnapshot.forEach((doc) => {
        fetchedListings.push({ id: doc.id, ...doc.data() } as Listing);
      });
      setListings(fetchedListings);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'listings');
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = listings.filter(l => 
    l.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative bg-indigo-900 rounded-3xl overflow-hidden py-20 px-8 text-center text-white shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-900 to-indigo-800 opacity-90"></div>
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold tracking-tight"
          >
            Rent anything, <span className="text-indigo-400">anywhere.</span>
          </motion.h1>
          <p className="text-xl text-indigo-100 max-w-2xl mx-auto">
            Access thousands of high-value items from people in your community. Save money, reduce waste, and earn extra cash.
          </p>
          
          <div className="max-w-2xl mx-auto bg-white rounded-2xl p-2 shadow-xl flex items-center">
            <div className="flex-1 flex items-center px-4">
              <Search className="h-5 w-5 text-gray-400 mr-2" />
              <input 
                type="text" 
                placeholder="Search for cameras, tools, camping gear..."
                className="w-full py-3 bg-transparent text-gray-900 focus:outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all">
              Search
            </button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Browse by Category</h2>
        </div>
        <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
          <button 
            onClick={() => setSelectedCategory(null)}
            className={`flex-shrink-0 px-6 py-3 rounded-full font-medium transition-all ${
              !selectedCategory ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-indigo-50 border border-gray-200'
            }`}
          >
            All Items
          </button>
          {CATEGORIES.map(cat => (
            <button 
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`flex-shrink-0 px-6 py-3 rounded-full font-medium transition-all ${
                selectedCategory === cat ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-indigo-50 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Listings Grid */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-gray-900">
            {selectedCategory ? `${selectedCategory} near you` : 'Featured Near You'}
          </h2>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-10 text-sm font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
              <ArrowDownWideNarrow className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="bg-white rounded-2xl h-80 animate-pulse border border-gray-100"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredListings.length > 0 ? (
              filteredListings.map(listing => (
                <div 
                  key={listing.id}
                  onClick={() => onSelectListing(listing.id)}
                  className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-indigo-100 hover:shadow-xl transition-all cursor-pointer"
                >
                  <div className="relative aspect-square overflow-hidden bg-gray-100">
                    <img 
                      src={listing.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format'} 
                      alt={listing.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex space-x-2">
                       {listing.tier === 1 && (
                         <span className="bg-amber-100 text-amber-700 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border border-amber-200 shadow-sm flex items-center">
                           <Zap className="h-3 w-3 mr-0.5" /> High-End
                         </span>
                       )}
                       <span className="bg-white/90 backdrop-blur-sm text-gray-800 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full shadow-sm">
                         {listing.category}
                       </span>
                    </div>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-gray-900 truncate flex-1">{listing.title}</h3>
                      <div className="flex items-center text-amber-400 text-xs ml-2">
                        <Star className="h-3 w-3 fill-current mr-0.5" />
                        <span className="text-gray-600 font-medium font-mono">4.9</span>
                      </div>
                    </div>
                    <div className="flex items-center text-gray-500 text-xs">
                      <MapPin className="h-3 w-3 mr-1" />
                      <span>{listing.location || 'Brooklyn, NY'}</span>
                    </div>
                    <div className="pt-2 flex items-center justify-between border-t border-gray-50 mt-2">
                      <div>
                        <span className="text-lg font-black text-indigo-600 font-mono">${listing.pricePerDay}</span>
                        <span className="text-xs text-gray-400 font-medium"> / day</span>
                      </div>
                      <div className="flex items-center text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                        <ShieldCheck className="h-3 w-3 mr-0.5" />
                        Verified
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-20 text-center space-y-4">
                 <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                   <Search className="h-8 w-8 text-gray-400" />
                 </div>
                 <p className="text-lg text-gray-500">No listings found matching your search.</p>
                 <button 
                  onClick={() => {setSearchTerm(''); setSelectedCategory(null);}}
                  className="text-indigo-600 font-bold hover:underline"
                >
                  Clear all filters
                 </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Trust Banner */}
      <section className="bg-white rounded-3xl p-10 border border-indigo-50 shadow-sm flex flex-col md:flex-row items-center justify-between">
        <div className="space-y-4 text-center md:text-left max-w-xl">
          <h2 className="text-3xl font-extrabold text-gray-900 leading-tight">Built on a foundation of <span className="text-indigo-600 underline decoration-indigo-200 underline-offset-4">Trust.</span></h2>
          <p className="text-gray-600">Our proprietary Trust Score™ system uses machine learning and identity verification to ensure every rental is secure, reliable, and insured up to $10,000.</p>
        </div>
        <div className="mt-8 md:mt-0 flex space-x-6">
           <div className="text-center">
             <div className="text-3xl font-black text-indigo-600 font-mono">100%</div>
             <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Secure</div>
           </div>
           <div className="border-l border-gray-200 mx-4"></div>
           <div className="text-center">
             <div className="text-3xl font-black text-indigo-600 font-mono">24/7</div>
             <div className="text-xs text-gray-400 font-bold uppercase tracking-wider">Support</div>
           </div>
        </div>
      </section>
    </div>
  );
}
