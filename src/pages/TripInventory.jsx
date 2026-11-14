import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MapPin, 
  ArrowUpRight, 
  ArrowLeft, 
  Calendar, 
  Users, 
  Compass, 
  Mountain, 
  ShieldCheck, 
  Clock, 
  MoreHorizontal, 
  X, 
  FileText, 
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { getTrips, getBookingsWithDetails, createTrip, updateTrip, getCustomers, deleteTrips } from '../services/api';
import { useDialog } from '../Store';

export default function TripInventory() {
  const { showAlert, showConfirm } = useDialog();

  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // View state: null = catalog, object = active experience detail view (Figma Image 6)
  const [selectedExperience, setSelectedExperience] = useState(null);
  const [detailTab, setDetailTab] = useState('Overview');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    product_category: 'Expedition',
    days: 13,
    nights: 12,
    notes: '',
    campaign_start_date: '',
    campaign_end_date: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [tripsData, bookingsData, custData] = await Promise.all([
        getTrips(),
        getBookingsWithDetails().catch(() => []),
        getCustomers().catch(() => [])
      ]);
      setTrips(Array.isArray(tripsData) ? tripsData : []);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      setCustomers(Array.isArray(custData) ? custData : []);
    } catch (err) {
      console.error("Failed to load experience inventory", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Authentic Prototype Experiences Data (Merged with live DB trips)
  const defaultExperiences = [
    {
      id: 'exp-1',
      name: 'Annapurna Base Camp',
      location: 'Nepal',
      partner: 'Himalayan Trails Co.',
      partner_loc: 'Kathmandu, Nepal',
      type: 'Expedition',
      duration: '13 days',
      max_group: 14,
      booked: 12,
      capacity_max: 14,
      altitude: '4,130 m',
      min_age: '16+ years',
      price: 1850,
      partner_rate: 1572.50,
      commission: '15% per booking',
      next_departure: '18 Nov 2026',
      status: 'Published',
      description: 'A small-group Himalayan journey through rhododendron forests and alpine villages to the heart of the Annapurna sanctuary.',
      departures: [
        { dates: '18–30 Nov 2026', booked: '12 / 14', readiness: '2 docs missing', type: 'warning', status: 'Open' },
        { dates: '05–17 Dec 2026', booked: '8 / 14', readiness: 'Ready to go', type: 'success', status: 'Open' },
        { dates: '19–31 Dec 2026', booked: '6 / 14', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    },
    {
      id: 'exp-2',
      name: 'Dolomites Ski Foundations',
      location: 'Italy',
      partner: 'Alpine Collective',
      partner_loc: 'Cortina, Italy',
      type: 'Ski course',
      duration: '6 days',
      max_group: 10,
      booked: 8,
      capacity_max: 10,
      altitude: '2,800 m',
      min_age: '18+ years',
      price: 1250,
      partner_rate: 1062.50,
      commission: '15% per booking',
      next_departure: '22 Nov 2026',
      status: 'Published',
      description: 'Precision off-piste technique and avalanche safety in the dramatic Italian Dolomites.',
      departures: [
        { dates: '22–27 Nov 2026', booked: '8 / 10', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    },
    {
      id: 'exp-3',
      name: 'Northern Lights Escape',
      location: 'Norway',
      partner: 'Arctic North Travel',
      partner_loc: 'Tromsø, Norway',
      type: 'Trip',
      duration: '5 days',
      max_group: 18,
      booked: 16,
      capacity_max: 18,
      altitude: '400 m',
      min_age: '12+ years',
      price: 1550,
      partner_rate: 1317.50,
      commission: '15% per booking',
      next_departure: '24 Nov 2026',
      status: 'Published',
      description: 'Chasing auroras, reindeer sledding, and fjord wilderness in the Arctic circle.',
      departures: [
        { dates: '24–28 Nov 2026', booked: '16 / 18', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    },
    {
      id: 'exp-4',
      name: 'Everest Panorama Trek',
      location: 'Nepal',
      partner: 'Himalayan Trails Co.',
      partner_loc: 'Kathmandu, Nepal',
      type: 'Expedition',
      duration: '9 days',
      max_group: 12,
      booked: 10,
      capacity_max: 12,
      altitude: '3,860 m',
      min_age: '14+ years',
      price: 1450,
      partner_rate: 1232.50,
      commission: '15% per booking',
      next_departure: '28 Nov 2026',
      status: 'Published',
      description: 'Iconic Sherpa heritage and breathtaking views of Everest, Lhotse, and Ama Dablam.',
      departures: [
        { dates: '28 Nov–6 Dec 2026', booked: '10 / 12', readiness: '3 payments due', type: 'warning', status: 'Open' }
      ]
    },
    {
      id: 'exp-5',
      name: 'Tour du Mont Blanc',
      location: 'France',
      partner: 'Alpine Collective',
      partner_loc: 'Chamonix, France',
      type: 'Expedition',
      duration: '10 days',
      max_group: 12,
      booked: 6,
      capacity_max: 12,
      altitude: '2,665 m',
      min_age: '16+ years',
      price: 1710,
      partner_rate: 1453.50,
      commission: '15% per booking',
      next_departure: '05 Dec 2026',
      status: 'Published',
      description: 'Trekking through the dramatic glaciers and high mountain passes of France, Italy, and Switzerland.',
      departures: [
        { dates: '05–15 Dec 2026', booked: '6 / 12', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    },
    {
      id: 'exp-6',
      name: 'Iceland Ring Road',
      location: 'Iceland',
      partner: 'Northbound Journeys',
      partner_loc: 'Reykjavik, Iceland',
      type: 'Trip',
      duration: '8 days',
      max_group: 16,
      booked: 9,
      capacity_max: 16,
      altitude: '800 m',
      min_age: '10+ years',
      price: 2100,
      partner_rate: 1785.00,
      commission: '15% per booking',
      next_departure: '12 Dec 2026',
      status: 'Published',
      description: 'Waterfalls, black sand beaches, geothermal hot springs, and glacier lagoons.',
      departures: [
        { dates: '12–19 Dec 2026', booked: '9 / 16', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    },
    {
      id: 'exp-7',
      name: 'Niseko Powder Progression',
      location: 'Japan',
      partner: 'Hokkaido Mountain Co.',
      partner_loc: 'Niseko, Japan',
      type: 'Ski course',
      duration: '7 days',
      max_group: 8,
      booked: 0,
      capacity_max: 8,
      altitude: '1,308 m',
      min_age: '18+ years',
      price: 1890,
      partner_rate: 1606.50,
      commission: '15% per booking',
      next_departure: 'Not scheduled',
      status: 'Draft',
      description: 'Deep powder ski instruction, tree runs, and traditional onsen culture.',
      departures: []
    }
  ];

  // Merge DB trips with prototype experiences
  const allExperiences = [
    ...defaultExperiences,
    ...trips.filter(t => !defaultExperiences.some(d => d.name.toLowerCase() === t.name.toLowerCase())).map(t => ({
      id: t.id,
      name: t.name,
      location: 'India / Himalayas',
      partner: 'Olixora Operations',
      partner_loc: 'India',
      type: t.product_category || 'Expedition',
      duration: `${t.days || 6} days`,
      max_group: 16,
      booked: 8,
      capacity_max: 16,
      altitude: '3,800 m',
      min_age: '14+ years',
      price: 1350,
      partner_rate: 1150,
      commission: '15% per booking',
      next_departure: '15 Dec 2026',
      status: 'Published',
      description: t.notes || 'High altitude Himalayan trekking and expedition experience.',
      departures: [
        { dates: '15–21 Dec 2026', booked: '8 / 16', readiness: 'Ready to go', type: 'success', status: 'Open' }
      ]
    }))
  ];

  // Filter experiences
  const filteredExperiences = allExperiences.filter(exp => {
    const matchesSearch = exp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          exp.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || 
                            (categoryFilter === 'Expeditions' && exp.type === 'Expedition') ||
                            (categoryFilter === 'Trips' && exp.type === 'Trip') ||
                            (categoryFilter === 'Ski courses' && exp.type === 'Ski course');
    const matchesDestination = destinationFilter === 'All' || exp.location.includes(destinationFilter);
    const matchesStatus = statusFilter === 'All' || exp.status === statusFilter;
    return matchesSearch && matchesCategory && matchesDestination && matchesStatus;
  });

  const handleOpenAddModal = () => {
    setEditingTrip(null);
    setFormData({
      name: '',
      product_category: 'Expedition',
      days: 10,
      nights: 9,
      notes: '',
      campaign_start_date: '',
      campaign_end_date: ''
    });
    setIsModalOpen(true);
  };

  const handleSaveExperience = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      if (editingTrip) {
        await updateTrip(editingTrip.id, formData);
        showAlert('Updated', `${formData.name} was updated successfully.`, 'success');
      } else {
        await createTrip(formData);
        showAlert('Created', `${formData.name} was published to catalog.`, 'success');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      showAlert('Save Error', err.message, 'error');
    }
  };

  // If user clicked an experience, render Figma Image 6 (Detail View)!
  if (selectedExperience) {
    const exp = selectedExperience;
    return (
      <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans animate-fadeIn">
        
        {/* Back Link */}
        <button
          type="button"
          onClick={() => setSelectedExperience(null)}
          className="flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#111827] font-medium w-fit cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Back to experiences</span>
        </button>

        {/* Hero Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
              {exp.name}
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              {exp.location} / {exp.duration} / Moderate–challenging / OLX-EXP-001
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-[#EAF3ED] text-[#1E5338] text-xs font-medium">
              {exp.status}
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingTrip(exp);
                setFormData({
                  name: exp.name,
                  product_category: exp.type,
                  days: parseInt(exp.duration) || 10,
                  nights: (parseInt(exp.duration) || 10) - 1,
                  notes: exp.description,
                  campaign_start_date: '',
                  campaign_end_date: ''
                });
                setIsModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold shadow-xs"
            >
              Edit experience
            </button>
            <button className="p-2 rounded-xl border border-[#EBECEB] bg-white text-[#6B7280] hover:text-[#111827]">
              <MoreHorizontal size={15} />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-6 text-xs border-b border-[#EBECEB] pb-2">
          {['Overview', 'Departures 3', 'Travelers 26', 'Partner details', 'Documents'].map(tab => (
            <button
              key={tab}
              onClick={() => setDetailTab(tab)}
              className={`font-semibold pb-1 transition-all ${
                detailTab === tab 
                  ? 'border-b-2 border-[#1E5338] text-[#1E5338]' 
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 2-Column Detail Layout (65% Left, 35% Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 cols = 66%) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Card 1: The experience, at a glance */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-sm font-semibold text-[#111827] mb-2">The experience, at a glance</h3>
              <p className="text-xs text-[#4B5563] leading-relaxed mb-6">
                {exp.description}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#EBECEB]">
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.duration}</h4>
                  <span className="text-[11px] text-[#6B7280]">Duration</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.max_group} travelers</h4>
                  <span className="text-[11px] text-[#6B7280]">Max group size</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.altitude}</h4>
                  <span className="text-[11px] text-[#6B7280]">Highest altitude</span>
                </div>
                <div>
                  <h4 className="text-lg font-serif text-[#111827]">{exp.min_age}</h4>
                  <span className="text-[11px] text-[#6B7280]">Minimum age</span>
                </div>
              </div>
            </div>

            {/* Card 2: Upcoming departures */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[#111827]">Upcoming departures</h3>
                <button 
                  onClick={() => alert("Add departure modal")}
                  className="text-xs font-semibold text-[#1E5338] hover:underline"
                >
                  + Add departure
                </button>
              </div>

              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase">
                    <th className="pb-2.5">DATES</th>
                    <th className="pb-2.5">BOOKED</th>
                    <th className="pb-2.5">READINESS</th>
                    <th className="pb-2.5">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBECEB]">
                  {exp.departures.map((d, i) => (
                    <tr key={i} className="hover:bg-[#F8F9FA]">
                      <td className="py-3 font-medium text-[#111827]">{d.dates}</td>
                      <td className="py-3 text-[#4B5563]">{d.booked}</td>
                      <td className="py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          d.type === 'success' ? 'bg-[#EAF3ED] text-[#1E5338]' : 'bg-[#FBF4EA] text-[#D97706]'
                        }`}>
                          {d.readiness}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-[11px] font-medium">
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Card 3: Journey Timeline */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-sm font-semibold text-[#111827] mb-4">A journey worth remembering</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] flex flex-col gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#EAF3ED] text-[#1E5338] text-[10px] font-bold w-fit">
                    01–03
                  </span>
                  <h4 className="font-semibold text-xs text-[#111827] mt-1">Kathmandu to Chhomrong</h4>
                  <p className="text-[11px] text-[#6B7280]">Arrive, connect, and begin the trail</p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] flex flex-col gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#EAF3ED] text-[#1E5338] text-[10px] font-bold w-fit">
                    04–08
                  </span>
                  <h4 className="font-semibold text-xs text-[#111827] mt-1">Into the sanctuary</h4>
                  <p className="text-[11px] text-[#6B7280]">Ascend to Annapurna Base Camp</p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] flex flex-col gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#EAF3ED] text-[#1E5338] text-[10px] font-bold w-fit">
                    09–13
                  </span>
                  <h4 className="font-semibold text-xs text-[#111827] mt-1">The way home</h4>
                  <p className="text-[11px] text-[#6B7280]">Descend, unwind, and celebrate</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column (4 cols = 33%) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Card 1: Operating Partner */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-3">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                OPERATING PARTNER
              </span>
              <div>
                <h4 className="text-base font-serif text-[#111827]">{exp.partner}</h4>
                <p className="text-xs text-[#6B7280]">{exp.partner_loc}</p>
              </div>

              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338] text-xs font-medium w-fit">
                Verified partner
              </span>

              <p className="text-xs text-[#4B5563] pt-2 border-t border-[#EBECEB]">
                {exp.commission}
              </p>

              <a href="#" className="text-xs text-[#1E5338] hover:underline flex items-center gap-1 font-medium">
                View partner agreement ↗
              </a>
            </div>

            {/* Card 2: Pricing & Revenue */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-3">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                PRICING & REVENUE
              </span>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6B7280]">Retail price / traveler</span>
                <span className="font-semibold text-[#111827]">${exp.price.toLocaleString()}</span>
              </div>

              <div className="flex items-center justify-between text-xs pb-3 border-b border-[#EBECEB]">
                <span className="text-[#6B7280]">Partner rate / traveler</span>
                <span className="font-semibold text-[#111827]">${exp.partner_rate.toLocaleString()}</span>
              </div>

              <div className="pt-1">
                <span className="text-[10px] font-semibold text-[#8B98A5] uppercase tracking-wider block">
                  NEXT DEPARTURE · 18 NOV
                </span>
                <h3 className="text-3xl font-serif text-[#111827] mt-1">
                  ${(exp.price * exp.booked).toLocaleString()}
                </h3>
                <span className="text-xs text-[#6B7280]">{exp.booked} travelers booked</span>
              </div>
            </div>

            {/* Card 3: Trip Essentials */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-3">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                TRIP ESSENTIALS
              </span>

              <a href="#" className="flex items-center justify-between text-xs text-[#111827] hover:text-[#1E5338] group">
                <div>
                  <span className="font-medium block">Itinerary & inclusions</span>
                  <span className="text-[11px] text-[#6B7280]">PDF · Updated 10 Nov</span>
                </div>
                <ArrowUpRight size={14} className="text-[#9CA3AF] group-hover:text-[#1E5338]" />
              </a>

              <div className="h-px bg-[#EBECEB]" />

              <a href="#" className="flex items-center justify-between text-xs text-[#111827] hover:text-[#1E5338] group">
                <div>
                  <span className="font-medium block">Packing & altitude guide</span>
                  <span className="text-[11px] text-[#6B7280]">PDF · Updated 08 Nov</span>
                </div>
                <ArrowUpRight size={14} className="text-[#9CA3AF] group-hover:text-[#1E5338]" />
              </a>
            </div>

          </div>

        </div>

      </div>
    );
  }

  // Otherwise, render Catalog View (Figma Image 5)
  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans">
      
      {/* ─── 1. HERO HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
            A world of possibility. All organized.
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            Manage your partner-powered expeditions, trips, and ski courses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => alert("Partner directory modal")}
            className="px-4 py-2 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer"
          >
            Manage partners
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Add experience</span>
          </button>
        </div>
      </div>

      {/* ─── 2. TOP 4 METRICS CARDS ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">{allExperiences.length || 24}</h3>
          <span className="text-xs text-[#6B7280]">Total experiences</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">18</h3>
          <span className="text-xs text-[#6B7280]">Published</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">12</h3>
          <span className="text-xs text-[#6B7280]">Upcoming departures</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[110px]">
          <h3 className="text-3xl font-serif text-[#111827]">7</h3>
          <span className="text-xs text-[#6B7280]">Local partners</span>
        </div>
      </div>

      {/* ─── 3. CATEGORY TABS & FILTER BAR ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          {['All', 'Expeditions', 'Trips', 'Ski courses'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`font-semibold pb-1 border-b-2 transition-all ${
                categoryFilter === cat 
                  ? 'border-[#1E5338] text-[#1E5338]' 
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {cat === 'All' ? `All experiences ${allExperiences.length}` : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search experiences"
              className="pl-8 pr-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E5338] shadow-2xs w-48"
            />
          </div>

          <select
            value={destinationFilter}
            onChange={e => setDestinationFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#4B5563] shadow-2xs"
          >
            <option value="All">All destinations</option>
            <option value="Nepal">Nepal</option>
            <option value="Italy">Italy</option>
            <option value="Norway">Norway</option>
            <option value="France">France</option>
            <option value="Iceland">Iceland</option>
            <option value="Japan">Japan</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#4B5563] shadow-2xs"
          >
            <option value="All">Status</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
      </div>

      {/* ─── 4. MAIN EXPERIENCES TABLE (WITH CAPACITY PROGRESS BARS) ─── */}
      <div className="bg-white border border-[#EBECEB] rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider bg-[#F8F9FA]">
                <th className="py-3 px-4 font-semibold">EXPERIENCE / PARTNER</th>
                <th className="py-3 px-4 font-semibold">TYPE</th>
                <th className="py-3 px-4 font-semibold">NEXT DEPARTURE</th>
                <th className="py-3 px-4 font-semibold">CAPACITY</th>
                <th className="py-3 px-4 font-semibold">FROM</th>
                <th className="py-3 px-4 font-semibold">STATUS</th>
                <th className="py-3 px-4 w-10 text-right"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EBECEB]">
              {filteredExperiences.map((exp) => {
                const percentBooked = Math.round((exp.booked / exp.capacity_max) * 100) || 0;
                return (
                  <tr 
                    key={exp.id}
                    onClick={() => setSelectedExperience(exp)}
                    className="hover:bg-[#F8F9FA] transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#111827] block group-hover:text-[#1E5338] transition-colors">
                        {exp.name}
                      </span>
                      <span className="text-[#6B7280] text-[11px]">{exp.location} · {exp.partner}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563]">
                      {exp.type}
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563]">
                      {exp.next_departure}
                    </td>
                    <td className="py-3.5 px-4 w-44">
                      <div className="flex items-center justify-between text-[11px] text-[#4B5563] mb-1">
                        <span>{exp.booked} / {exp.capacity_max} booked</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#EAF3ED] overflow-hidden">
                        <div 
                          style={{ width: `${percentBooked}%` }}
                          className="h-full bg-[#1E5338] rounded-full transition-all"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#111827]">
                      ${exp.price.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                        exp.status === 'Published' 
                          ? 'bg-[#EAF3ED] text-[#1E5338]' 
                          : 'bg-[#F2F4F2] text-[#6B7280]'
                      }`}>
                        {exp.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <ArrowUpRight size={14} className="text-[#9CA3AF] group-hover:text-[#1E5338] inline-block" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EBECEB] flex items-center justify-between text-xs text-[#6B7280]">
          <span>Showing 1–{filteredExperiences.length} of {allExperiences.length} experiences</span>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1 rounded-lg border border-[#EBECEB] bg-white text-[#4B5563]" disabled>
              Previous
            </button>
            <button className="px-3 py-1 rounded-lg border border-[#EBECEB] bg-white text-[#4B5563] hover:bg-[#F8F9FA]">
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* ─── ADD / EDIT EXPERIENCE MODAL ─── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fadeIn">
          <div className="fixed inset-0" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-[#EBECEB] p-6 flex flex-col gap-4 z-10 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
              <h3 className="text-xl font-serif text-[#111827]">
                {editingTrip ? 'Edit Experience' : 'Add New Experience'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-[#9CA3AF] hover:text-[#111827]">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveExperience} className="flex flex-col gap-3 text-xs">
              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Experience Name</label>
                <input 
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Annapurna Base Camp"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Category / Type</label>
                  <select
                    value={formData.product_category}
                    onChange={e => setFormData({ ...formData, product_category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338] bg-white"
                  >
                    <option value="Expedition">Expedition</option>
                    <option value="Ski course">Ski course</option>
                    <option value="Trip">Trip</option>
                    <option value="Trek">Trek</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Duration (Days)</label>
                  <input 
                    type="number"
                    min="1"
                    value={formData.days}
                    onChange={e => setFormData({ ...formData, days: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Overview Description</label>
                <textarea 
                  rows={3}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="A brief overview of the terrain, altitude, and itinerary..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EBECEB]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EBECEB] text-xs font-medium text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold"
                >
                  Save Experience
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
