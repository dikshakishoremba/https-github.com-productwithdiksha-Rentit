import React, { useState, useEffect } from 'react';
import { auth, signInWithGoogle, db } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, getDocFromServer, collection, query, where, onSnapshot, writeBatch } from 'firebase/firestore';
import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { ListingForm } from './components/ListingForm';
import { ListingDetails } from './components/ListingDetails';
import { Profile } from './components/Profile';
import { MyRentals } from './components/MyRentals';
import { HowItWorks } from './components/HowItWorks';
import { Inbox } from './components/Inbox';
import { NotificationModal } from './components/NotificationModal';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'home' | 'listing-form' | 'details' | 'profile' | 'my-rentals' | 'how-it-works' | 'inbox'>('home');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [unviewedNotifications, setUnviewedNotifications] = useState<any[]>([]);
  const [rentalsTab, setRentalsTab] = useState<'rented' | 'lending'>('rented');

  useEffect(() => {
    // Critical: Test Firestore connection on boot
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error: any) {
        if (error.message?.includes('the client is offline') || error.code === 'unavailable') {
          console.error("Firestore connection issue:", error.message);
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (authUser) {
        // Check if user exists in Firestore, if not create basic profile
        const userRef = doc(db, 'users', authUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              displayName: authUser.displayName || 'Anonymous',
              photoURL: authUser.photoURL || '',
              trustScore: 40, // Baseline trust
              userLevel: 'Novice',
              createdAt: serverTimestamp(),
            });
          } else if (!userSnap.data().userLevel) {
            // Migration for existing users
            await setDoc(userRef, { 
              userLevel: 'Novice',
              trustScore: userSnap.data().trustScore || 40 
            }, { merge: true });
          }
        } catch (err) {
          console.error("Error syncing user profile:", err);
        }
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []); // Run once on mount

  useEffect(() => {
    let unsubscribeNotifs: (() => void) | undefined;

    if (user) {
      // Listen for notifications
      const q = query(
        collection(db, 'notifications'), 
        where('recipientId', '==', user.uid),
        where('viewed', '==', false)
      );
      
      unsubscribeNotifs = onSnapshot(q, (snapshot) => {
        const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setUnviewedNotifications(notifs);
        
        // Show modal if we have unviewed notifs and we are on home
        if (notifs.length > 0 && view === 'home') {
          setShowNotificationModal(true);
        }
      }, (error) => {
        console.error("Notification listener error:", error);
      });
    }

    return () => {
      unsubscribeNotifs?.();
    };
  }, [user, view]); // Re-subscribe when user or view changes

  const handleAcceptFromModal = async (rentalId: string) => {
    // Mark shown notifications for this session as viewed
    const batch = writeBatch(db);
    unviewedNotifications.forEach(n => {
      batch.update(doc(db, 'notifications', n.id), { viewed: true });
    });
    await batch.commit();
    
    setShowNotificationModal(false);
    setRentalsTab('lending');
    setView('my-rentals');
  };

  const navigateToDetails = (id: string) => {
    setSelectedListingId(id);
    setView('details');
  };

  const handleSetView = (newView: any) => {
    if (newView === 'my-rentals' && view !== 'my-rentals') {
      setRentalsTab('rented'); // Default when clicking from navbar
    }
    setView(newView);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <Navbar user={user} setView={handleSetView} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Home onSelectListing={navigateToDetails} />
            </motion.div>
          )}
          
          {view === 'listing-form' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ListingForm onComplete={() => handleSetView('home')} />
            </motion.div>
          )}

          {view === 'details' && selectedListingId && (
            <motion.div
              key="details"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <ListingDetails id={selectedListingId} onBack={() => handleSetView('home')} user={user} />
            </motion.div>
          )}

          {view === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Profile user={user} setView={handleSetView} />
            </motion.div>
          )}

          {view === 'my-rentals' && (
            <motion.div
              key="rentals"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <MyRentals 
                user={user} 
                setView={handleSetView} 
                onSelectListing={navigateToDetails} 
                defaultTab={rentalsTab}
              />
            </motion.div>
          )}

          {view === 'how-it-works' && (
            <motion.div
              key="how-it-works"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <HowItWorks />
            </motion.div>
          )}

          {view === 'inbox' && (
            <motion.div
              key="inbox"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Inbox user={user} setView={handleSetView} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showNotificationModal && (
            <NotificationModal 
              notifications={unviewedNotifications} 
              onClose={() => setShowNotificationModal(false)}
              onAccept={handleAcceptFromModal}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
