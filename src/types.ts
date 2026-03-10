export interface TripEntry {
  id: string;
  date: string;
  shift: 'Day' | 'Night';
  driverName: string;
  truckNumber: string;
  tripsCount: number;
  perTripAmount: number;
  remarks: string;
}

export interface TripSummary {
  driverName: string;
  truckNumber: string;
  numberOfTrips: number;
  totalAmount: number;
}

export interface DriverProfile {
  name: string;
  contactNumber: string;
  photoUrl?: string;
  idCardNumber?: string;
  notes?: string;
}
