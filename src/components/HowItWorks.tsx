import React from 'react';
import { Search, Calendar, ShieldCheck, Repeat, PlusCircle, CheckCircle2, DollarSign, MessageCircle, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export function HowItWorks() {
  return (
    <div className="max-w-5xl mx-auto space-y-20 pb-20">
      <section className="text-center space-y-4 pt-10">
        <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tight">How <span className="text-indigo-600">Rentit</span> Works</h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto">The simplest, safest way to share high-value items within your community.</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* For Renters */}
        <div className="space-y-8 bg-white p-10 rounded-3xl border border-gray-100 shadow-sm">
          <div className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
            <Search className="h-8 w-8" />
          </div>
          <h2 className="text-3xl font-black text-gray-900">For Renters</h2>
          
          <div className="space-y-10">
            <Step 
              number="01"
              title="Discover"
              content="Browse thousands of items in your neighborhood, from professional cameras to specialized power tools."
            />
            <Step 
              number="02"
              title="Request & Pay"
              content="Send a rental request for your desired dates. Our secure payment system holds the funds until the rental is successful."
            />
            <Step 
              number="03"
              title="Pick Up & Use"
              content="Coordinate with the lender for a local pickup. Use the item for your project, trip, or event."
            />
            <Step 
              number="04"
              title="Return & Review"
              content="Return the item in its original condition and leave a review to help build the community trust."
            />
          </div>
        </div>

        {/* For Lenders */}
        <div className="space-y-8 bg-indigo-900 p-10 rounded-3xl text-white shadow-xl">
          <div className="bg-white w-16 h-16 rounded-2xl flex items-center justify-center text-indigo-900 shadow-lg">
            <PlusCircle className="h-8 w-8" />
          </div>
          <h2 className="text-3xl font-black">For Lenders</h2>
          
          <div className="space-y-10 text-indigo-100">
            <Step 
              number="01"
              title="List with AI"
              content="Snap a photo and let our AI suggest the best description and daily price based on market value."
              darkMode
            />
            <Step 
              number="02"
              title="Approve Renters"
              content="Screen potential renters using our Trust Score™ system. You have full control over who rents your gear."
              darkMode
            />
            <Step 
              number="03"
              title="Handover"
              content="Set a convenient pickup location. Every rental is automatically covered by our $10,000 Lender Guarantee."
              darkMode
            />
            <Step 
              number="04"
              title="Get Paid"
              content="Earnings are released to your balance as soon as the item is returned. No awkward cash exchanges."
              darkMode
            />
          </div>
        </div>
      </div>

      {/* Trust Section */}
      <section className="bg-amber-50 rounded-3xl p-12 border border-amber-100 text-center space-y-8">
        <div className="bg-white w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-sm border border-amber-200">
          <ShieldCheck className="h-10 w-10 text-amber-600" />
        </div>
        <div className="space-y-2">
          <h3 className="text-3xl font-black text-gray-900">Safety is our Priority</h3>
          <p className="text-gray-600 max-w-xl mx-auto italic font-medium">"We've designed Rentit to remove the friction and fear from peer-to-peer sharing."</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
           <TrustCard 
            title="Identity Verification"
            content="We use advanced biometric and social verification to ensure every user is exactly who they say they are."
           />
           <TrustCard 
            title="$10k Lender Guarantee"
            content="In the rare event of damage or loss, our built-in insurance protects your assets up to $10,000 USD."
           />
           <TrustCard 
            title="Secure Payments"
            content="All transactions are encrypted and processed through industry-leading payment partners."
           />
        </div>
      </section>

      <section className="flex flex-col items-center space-y-6">
        <h2 className="text-3xl font-black text-gray-900">Ready to get started?</h2>
        <div className="flex space-x-4">
          <button className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black flex items-center hover:bg-indigo-700 transition-all shadow-lg hover:scale-105">
            Start Browsing <ArrowRight className="h-5 w-5 ml-2" />
          </button>
          <button className="bg-white border border-gray-200 text-gray-900 px-8 py-4 rounded-2xl font-black hover:bg-gray-50 transition-all">
            List an Item
          </button>
        </div>
      </section>
    </div>
  );
}

function Step({ number, title, content, darkMode }: { number: string, title: string, content: string, darkMode?: boolean }) {
  return (
    <div className="flex space-x-6">
      <div className={`text-3xl font-black font-mono shrink-0 ${darkMode ? 'text-indigo-400' : 'text-indigo-600'}`}>
        {number}
      </div>
      <div className="space-y-1">
        <h4 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{title}</h4>
        <p className={`text-sm leading-relaxed ${darkMode ? 'text-indigo-100' : 'text-gray-500'}`}>{content}</p>
      </div>
    </div>
  );
}

function TrustCard({ title, content }: { title: string, content: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-amber-100 space-y-3">
      <div className="flex items-center text-amber-600">
        <CheckCircle2 className="h-5 w-5 mr-2" />
        <h4 className="font-bold text-gray-900">{title}</h4>
      </div>
      <p className="text-sm text-gray-600 leading-relaxed">{content}</p>
    </div>
  );
}
