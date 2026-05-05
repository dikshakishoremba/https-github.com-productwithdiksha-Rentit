import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Package, Search, PlusCircle, User as UserIcon, LogIn, Repeat, Inbox as InboxIcon } from 'lucide-react';
import { signInWithGoogle, db } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface NavbarProps {
  user: User | null;
  setView: (view: 'home' | 'listing-form' | 'details' | 'profile' | 'my-rentals' | 'how-it-works' | 'inbox') => void;
}

export function Navbar({ user, setView }: NavbarProps) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid),
      where('read', '==', false)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size);
    });
    return unsubscribe;
  }, [user]);

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex items-center cursor-pointer group" onClick={() => setView('home')}>
            <div className="bg-indigo-600 p-2 rounded-xl mr-3 group-hover:bg-black transition-all shadow-lg shadow-indigo-100">
              <Repeat className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-gray-900 uppercase italic">Rentit</span>
          </div>

          <div className="hidden md:flex items-center space-x-10">
            <button 
              onClick={() => setView('home')}
              className="text-gray-600 hover:text-indigo-600 font-bold transition-colors text-sm uppercase tracking-widest"
            >
              Browse
            </button>
            <button 
              onClick={() => setView('how-it-works')}
              className="text-gray-600 hover:text-indigo-600 font-bold transition-colors text-sm uppercase tracking-widest"
            >
              How it works
            </button>
            
            <div className="h-6 w-[1px] bg-gray-100 mx-2"></div>
            
            {user ? (
              <>
                <button 
                  onClick={() => setView('inbox')}
                  className="relative p-3 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl transition-all"
                  title="Inbox"
                >
                  <InboxIcon className="h-6 w-6" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-black h-5 w-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setView('listing-form')}
                  className="hidden sm:flex items-center bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black text-sm hover:bg-black transition-all shadow-lg shadow-indigo-100"
                >
                  <PlusCircle className="h-5 w-5 mr-2" />
                  List Item
                </button>
                <button
                  onClick={() => setView('my-rentals')}
                  className="p-3 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl transition-all"
                  title="My Rentals"
                >
                  <Package className="h-6 w-6" />
                </button>
                <button
                  onClick={() => setView('profile')}
                  className="flex items-center space-x-3 bg-gray-50 pl-1 pr-4 py-1 rounded-2xl border border-gray-100 hover:bg-white hover:shadow-md transition-all group"
                >
                  <img 
                    src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
                    alt="profile" 
                    className="h-10 w-10 rounded-xl border-2 border-white shadow-sm"
                  />
                  <span className="text-sm font-black text-gray-900 group-hover:text-indigo-600">{user.displayName?.split(' ')[0]}</span>
                </button>
              </>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="flex items-center bg-gray-900 text-white px-6 py-3 rounded-2xl font-black text-sm hover:bg-black transition-all shadow-lg shadow-gray-200"
              >
                <LogIn className="h-5 w-5 mr-2" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
