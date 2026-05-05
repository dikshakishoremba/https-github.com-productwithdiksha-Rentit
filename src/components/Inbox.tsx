import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, limit } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { Bell, Inbox as InboxIcon, CheckCircle2, Clock, Trash2, ArrowRight, Loader2 } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface InboxProps {
  user: FirebaseUser | null;
  setView: (view: any) => void;
}

export function Inbox({ user, setView }: InboxProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'notifications'),
        where('recipientId', '==', user?.uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const querySnapshot = await getDocs(q);
      const notifs = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(notifs);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true, viewed: true });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true, viewed: true } : n));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-black text-gray-900 flex items-center">
          <InboxIcon className="h-10 w-10 mr-4 text-indigo-600" />
          Inbox
        </h1>
        <div className="bg-indigo-50 text-indigo-600 px-4 py-1 rounded-full text-sm font-bold">
          {notifications.filter(n => !n.read).length} Unread
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-[32px] p-20 text-center border border-gray-100 shadow-sm space-y-4">
          <div className="bg-gray-50 h-24 w-24 rounded-full flex items-center justify-center mx-auto">
            <Bell className="h-10 w-10 text-gray-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Your inbox is empty</h2>
          <p className="text-gray-400">When you receive requests or updates, they'll appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif) => (
            <div 
              key={notif.id} 
              className={`bg-white rounded-3xl p-6 border transition-all flex items-center justify-between group ${notif.read ? 'border-gray-100 opacity-75' : 'border-indigo-100 shadow-md shadow-indigo-100/20'}`}
              onClick={() => !notif.read && markAsRead(notif.id)}
            >
              <div className="flex items-center space-x-6">
                <div className={`p-3 rounded-2xl ${notif.read ? 'bg-gray-50 text-gray-400' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'}`}>
                  <Bell className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className={`text-lg font-bold ${notif.read ? 'text-gray-600' : 'text-gray-900'}`}>{notif.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{notif.message}</p>
                  <div className="flex items-center space-x-3 pt-1">
                    <span className="flex items-center text-[10px] font-mono font-bold text-gray-400 uppercase">
                      <Clock className="h-3 w-3 mr-1" />
                      {notif.createdAt?.toDate().toLocaleDateString()}
                    </span>
                    {!notif.read && (
                      <span className="h-2 w-2 bg-indigo-600 rounded-full"></span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {notif.type === 'new_rental_request' && (
                  <button 
                    onClick={() => {
                      markAsRead(notif.id);
                      setView('my-rentals');
                    }}
                    className="flex items-center space-x-2 px-6 py-3 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-all text-sm"
                  >
                    <span>View Request</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                {!notif.read && (
                  <button 
                    onClick={() => markAsRead(notif.id)}
                    className="p-3 text-gray-300 hover:text-green-500 transition-colors"
                    title="Mark as read"
                  >
                    <CheckCircle2 className="h-6 w-6" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
