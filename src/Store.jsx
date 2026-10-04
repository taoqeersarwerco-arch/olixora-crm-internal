import React, { createContext, useContext, useState } from 'react';

const CRMContext = createContext();

export function CRMProvider({ children }) {
  // Initial Mock State
  const [trips, setTrips] = useState([
    { id: 'T1', name: 'Kuari Pass Trek', date: 'Nov 12', capacity: 12, booked: 8, gear: { 'Trekking Poles': { total: 30, reserved: 12 } } },
    { id: 'T2', name: 'Winter Ski Beginner', date: 'Jan 15', capacity: 15, booked: 14, gear: { 'Ski Boots (9)': { total: 10, reserved: 4 }, 'Ski Boots (10)': { total: 10, reserved: 6 } } },
  ]);

  const [customers, setCustomers] = useState([
    { id: 1, name: 'Rahul Sharma', status: 'Confirmed', tripId: 'T1', gearReq: 'Trekking Poles' },
    { id: 2, name: 'Ayesha Khan', status: 'Lead', tripId: 'T2', gearReq: 'Ski Boots (9)' },
  ]);

  const [content, setContent] = useState([
    { id: 'C1', date: 'Oct 20', product: 'Kedarkantha Trek', theme: 'Educational', status: 'Published' },
  ]);

  // Actions
  const confirmCustomer = (customerId) => {
    setCustomers(prev => prev.map(c => {
      if (c.id === customerId && c.status !== 'Confirmed') {
        // Find the trip and reserve gear/capacity
        setTrips(currentTrips => currentTrips.map(t => {
          if (t.id === c.tripId) {
            const newGear = { ...t.gear };
            if (c.gearReq && newGear[c.gearReq]) {
              newGear[c.gearReq].reserved += 1;
            }
            return { ...t, booked: t.booked + 1, gear: newGear };
          }
          return t;
        }));
        return { ...c, status: 'Confirmed' };
      }
      return c;
    }));
  };

  return (
    <CRMContext.Provider value={{ trips, customers, content, confirmCustomer }}>
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  return useContext(CRMContext);
}
