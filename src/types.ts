export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  trustScore: number;
  userLevel: 'Novice' | 'Intermediate' | 'Pro';
  verifiedLinkedIn: boolean;
  createdAt: any;
}

export interface UserPrivate {
  email: string;
  phoneNumber: string;
  deviceId: string;
  isBanned: boolean;
}

export interface Listing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  pricePerDay: number;
  originalCost: number;
  location: string;
  imageUrl: string;
  isForPurchase: boolean;
  status: 'active' | 'inactive';
  tier: 1 | 2 | 3;
  createdAt: any;
}

export interface Rental {
  id: string;
  listingId: string;
  renterId: string;
  ownerId: string;
  startDate: any;
  endDate: any;
  totalPrice: number;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  createdAt: any;
}

export const CATEGORIES = [
  'Tools', 'Electronics', 'Outdoor Gear', 'Cameras', 'Party & Events', 'Musical Instruments', 'Vehicles', 'Other'
];
