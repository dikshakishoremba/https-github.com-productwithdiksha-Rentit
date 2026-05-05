import React, { useState } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, Camera, Sparkles, Loader2, DollarSign, MapPin, Tag, Info } from 'lucide-react';
import { CATEGORIES } from '../types';
import { getPriceRecommendation } from '../services/geminiService';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface ListingFormProps {
  onComplete: () => void;
}

export function ListingForm({ onComplete }: ListingFormProps) {
  const [loading, setLoading] = useState(false);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingReason, setPricingReason] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    category: CATEGORIES[0],
    description: '',
    pricePerDay: 0,
    originalCost: 0,
    location: '',
    isForPurchase: false,
    imageUrl: ''
  });

  const getRecommendedPrice = async () => {
    if (!formData.title || !formData.originalCost) {
      alert("Please enter item name and original cost first.");
      return;
    }
    setPricingLoading(true);
    try {
      const suggestion = await getPriceRecommendation(formData.title, formData.originalCost);
      setFormData(prev => ({ ...prev, pricePerDay: suggestion.price }));
      setPricingReason(suggestion.reasoning);
    } finally {
      setPricingLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const tier = formData.originalCost >= 1000 ? 1 : formData.originalCost >= 250 ? 2 : 3;
      
      await addDoc(collection(db, 'listings'), {
        ...formData,
        ownerId: auth.currentUser.uid,
        status: 'active',
        tier,
        createdAt: serverTimestamp(),
      });
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'listings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">
      <div className="flex items-center space-x-4">
        <button 
          onClick={onComplete}
          className="p-2 hover:bg-gray-100 rounded-full transition-all text-gray-500"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">List your item</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-8">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Product Name</label>
            <div className="relative">
              <input 
                required
                type="text" 
                placeholder="e.g. Sony A7III Mirrorless Camera"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              />
              <Tag className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Category</label>
              <select 
                className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium appearance-none"
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
              >
                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Location</label>
              <div className="relative">
                <input 
                  required
                  type="text" 
                  placeholder="e.g. Brooklyn, NY"
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                />
                <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Description</label>
            <textarea 
              required
              rows={4}
              placeholder="Tell renters about your item, its condition, and any accessories included..."
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Original Cost ($)</label>
              <div className="relative">
                <input 
                  required
                  type="number" 
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium font-mono"
                  value={formData.originalCost || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, originalCost: parseFloat(e.target.value) }))}
                />
                <DollarSign className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Rental Price / Day</label>
                <button 
                  type="button"
                  onClick={getRecommendedPrice}
                  disabled={pricingLoading}
                  className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md font-bold uppercase tracking-wider flex items-center hover:bg-indigo-100 transition-colors disabled:opacity-50"
                >
                  {pricingLoading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Sparkles className="h-3 w-3 mr-1" />}
                  AI Suggest
                </button>
              </div>
              <div className="relative">
                <input 
                  required
                  type="number" 
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium font-mono"
                  value={formData.pricePerDay || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, pricePerDay: parseFloat(e.target.value) }))}
                />
                <DollarSign className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
              </div>
              {pricingReason && (
                <div className="flex items-start space-x-1.5 mt-2 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100/50">
                  <Sparkles className="h-3 w-3 text-indigo-600 mt-0.5 flex-shrink-0" />
                  <p className="text-[10px] text-indigo-700 font-medium leading-tight">
                    <span className="font-bold uppercase">AI Note:</span> {pricingReason}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Image URL (Optional)</label>
            <div className="relative">
              <input 
                type="url" 
                placeholder="Paste an image link or leave empty for default"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all font-medium"
                value={formData.imageUrl}
                onChange={(e) => setFormData(prev => ({ ...prev, imageUrl: e.target.value }))}
              />
              <Camera className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          <div className="flex items-center bg-indigo-50 p-4 rounded-xl space-x-3 border border-indigo-100">
            <input 
              type="checkbox" 
              id="purchase"
              className="h-5 w-5 text-indigo-600 rounded focus:ring-indigo-600"
              checked={formData.isForPurchase}
              onChange={(e) => setFormData(prev => ({ ...prev, isForPurchase: e.target.checked }))}
            />
            <label htmlFor="purchase" className="text-sm font-medium text-indigo-900">Available for purchase? (Check this if you are also willing to sell the item)</label>
          </div>
        </div>

        <button 
          disabled={loading}
          type="submit"
          className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200 flex items-center justify-center disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : 'Confirm Listing'}
        </button>
      </form>
      
      <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 flex items-start space-x-4">
        <Info className="h-6 w-6 text-amber-600 flex-shrink-0 mt-1" />
        <div className="space-y-1">
          <h4 className="font-bold text-amber-900">Safety First</h4>
          <p className="text-sm text-amber-800 leading-relaxed">By listing your item, it will be automatically protected by our $10,000 Lender Guarantee. Ensure your description is accurate to avoid disputes.</p>
        </div>
      </div>
    </div>
  );
}
