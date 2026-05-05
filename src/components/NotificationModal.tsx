import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, ArrowRight, Package, User, Calendar, CreditCard, CheckCircle2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, updateDoc, writeBatch } from 'firebase/firestore';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface NotificationModalProps {
  notifications: any[];
  onClose: () => void;
  onAccept: (rentalId: string) => void;
}

export function NotificationModal({ notifications, onClose, onAccept }: NotificationModalProps) {
  // Group notifications by listingId
  const groupedByListing = notifications.reduce((acc: any, notif) => {
    const listingId = notif.data.listingId;
    if (!acc[listingId]) {
      acc[listingId] = {
        title: notif.data.listingTitle,
        requests: []
      };
    }
    acc[listingId].requests.push(notif);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-indigo-600 text-white">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-xl">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">New Requests</h2>
              <p className="text-sm text-indigo-100 italic">You have unread rental requests</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-8 overflow-y-auto space-y-8">
          {Object.entries(groupedByListing).map(([listingId, group]: [string, any]) => (
            <div key={listingId} className="space-y-4">
              <div className="flex items-center space-x-2 text-indigo-600">
                <Package className="h-5 w-5" />
                <h3 className="font-black uppercase text-xs tracking-widest">{group.title}</h3>
              </div>
              
              <div className="space-y-3">
                {group.requests.map((notif: any) => (
                  <div key={notif.id} className="bg-gray-50 rounded-2xl p-5 border border-gray-100 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                    <div className="flex items-center space-x-4">
                      <div className="bg-white p-2 rounded-xl border border-gray-100">
                        <User className="h-5 w-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{notif.data.renterName}</p>
                        <div className="flex items-center space-x-3 text-[10px] text-gray-500 font-mono uppercase mt-1">
                          <span className="flex items-center"><Calendar className="h-3 w-3 mr-1" /> Request sent</span>
                          <span className="flex items-center text-indigo-600 font-black"><CreditCard className="h-3 w-3 mr-1" /> ${notif.data.totalPrice}</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => onAccept(notif.data.rentalId)}
                      className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-black transition-all flex items-center space-x-2 shadow-sm"
                    >
                      <span>Accept</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 bg-gray-50 text-center border-t border-gray-100">
          <button onClick={onClose} className="text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors">
            Decide Later
          </button>
        </div>
      </motion.div>
    </div>
  );
}
