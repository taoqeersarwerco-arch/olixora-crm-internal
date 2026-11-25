import React, { useState } from 'react';
import { 
  BookOpen, 
  Settings, 
  Users, 
  Map, 
  FileText, 
  Calendar, 
  BarChart,
  CheckCircle,
  ChevronDown,
  Sparkles,
  Zap
} from 'lucide-react';

const manualSections = [
  {
    id: 'setup',
    title: '1. Initial Configuration & Setup',
    icon: <Settings size={20} className="text-[#FF6F59]" />,
    description: 'The very first steps to get your CRM ready for action.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>Before bringing in customers or building trips, you must configure the core of your CRM. Navigate to the <strong>Settings</strong> tab to complete these steps:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Brand & Invoice Settings:</strong> Upload your company logo, authorized signature, and update your business address. These details are <span className="text-[#163E2B] font-semibold">automatically injected</span> into every invoice you generate.</li>
          <li><strong>Team Access:</strong> Invite your operations team and travel agents. Assign roles so everyone has the correct access to customer data.</li>
          <li><strong>Social Moments Sync:</strong> Go to Marketing Data and hit "Sync Yearly Moments" to auto-populate major holidays and festivals into your Content Command Centre.</li>
        </ul>
        <div className="p-4 bg-[#F7F3EA] rounded-btn mt-4 border border-[#E6DFD1]">
          <p className="flex items-start gap-2">
            <Zap size={16} className="text-[#FF6F59] shrink-0 mt-0.5" />
            <span><strong>Automation Note:</strong> Brand settings only need to be configured once. All future PDF invoices will automatically fetch the latest logo and signature from the cloud.</span>
          </p>
        </div>
      </div>
    )
  },
  {
    id: 'customers',
    title: '2. Customer 360: Managing Travelers',
    icon: <Users size={20} className="text-[#FF6F59]" />,
    description: 'Ingesting leads and maintaining complete customer profiles.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>The <strong>Customer 360</strong> tab is your single source of truth for traveler data.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Creating Profiles:</strong> Add new travelers manually or import them. Capture essential details like Email, Phone, and Lead Source.</li>
          <li><strong>Tracking Status:</strong> Move customers through the funnel from <em>Lead</em> → <em>In Discussion</em> → <em>Booked</em> → <em>Completed</em>.</li>
          <li><strong>Document Management:</strong> Upload government IDs (Aadhar, Passports). These are securely stored in the cloud.</li>
        </ul>
        <div className="p-4 bg-[#F7F3EA] rounded-btn mt-4 border border-[#E6DFD1]">
          <p className="flex items-start gap-2">
            <Sparkles size={16} className="text-[#FF6F59] shrink-0 mt-0.5" />
            <span><strong>Workflow Tip:</strong> When a customer status is changed to "Booked", they are ready to be linked to a specific trip in the Trip Inventory.</span>
          </p>
        </div>
      </div>
    )
  },
  {
    id: 'inventory',
    title: '3. Trip Inventory: Building the Experience',
    icon: <Map size={20} className="text-[#FF6F59]" />,
    description: 'Creating itineraries and linking customers to their travel plans.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>Once you have a "Booked" customer, head over to the <strong>Trip Inventory</strong> tab.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Trip Creation:</strong> Create a new trip (e.g., "Bali Getaway 2026"). Define the destination, travel dates, and the total package value.</li>
          <li><strong>Assigning Customers:</strong> Link the trip to a specific customer profile. This connects their financial data to their CRM record.</li>
          <li><strong>Payment Tracking:</strong> Record partial payments, advances, and full settlements directly inside the trip module. The system will automatically calculate the pending balance.</li>
        </ul>
      </div>
    )
  },
  {
    id: 'invoices',
    title: '4. Automated Invoicing',
    icon: <FileText size={20} className="text-[#FF6F59]" />,
    description: 'Generating compliant, branded PDF invoices with one click.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>Invoicing is heavily automated to save you time. You can generate an invoice from the <strong>Customer 360</strong> panel.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Data Merging:</strong> The system pulls the Customer's Name, Trip Details, Package Value, and your Global Brand Settings into a beautiful template.</li>
          <li><strong>Generation:</strong> Click "Generate Invoice". The CRM calculates taxes, formats the document, and generates a secure PDF.</li>
          <li><strong>Cloud Storage:</strong> The PDF is <span className="text-[#163E2B] font-semibold">automatically uploaded</span> to your secure storage bucket. A direct link is saved to the customer's profile for easy access and sharing.</li>
        </ul>
        <div className="p-4 bg-[#F7F3EA] rounded-btn mt-4 border border-[#E6DFD1]">
          <p className="flex items-start gap-2">
            <Zap size={16} className="text-[#FF6F59] shrink-0 mt-0.5" />
            <span><strong>Automation Note:</strong> The Invoice Number is generated sequentially and atomically, ensuring no duplicates ever occur, even if multiple agents generate invoices at the same exact time.</span>
          </p>
        </div>
      </div>
    )
  },
  {
    id: 'marketing',
    title: '5. Content Command Centre',
    icon: <Calendar size={20} className="text-[#FF6F59]" />,
    description: 'Planning social media and marketing campaigns.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>Stay ahead of your marketing schedule using the <strong>Content Command Centre</strong>.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Unified Calendar:</strong> View all scheduled posts, upcoming festivals, and major travel seasons in one place.</li>
          <li><strong>Campaign Planning:</strong> Draft post copy, assign platforms (Instagram, LinkedIn), and mark statuses (Draft, Scheduled, Published).</li>
          <li><strong>Syncing Events:</strong> Remember to use the sync feature in Settings to never miss an important Indian festival or holiday to capitalize on travel marketing.</li>
        </ul>
      </div>
    )
  },
  {
    id: 'dashboard',
    title: '6. The Dashboard: Your 30,000-ft View',
    icon: <BarChart size={20} className="text-[#FF6F59]" />,
    description: 'Analyzing statistics and operational metrics.',
    content: (
      <div className="space-y-4 text-sm text-[#2F4C3D] leading-relaxed">
        <p>After configuring the CRM, adding customers, building trips, and generating invoices, the <strong>Overview Dashboard</strong> comes alive.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Revenue Metrics:</strong> See total package values, collected revenue, and pending balances across all active trips.</li>
          <li><strong>Lead Conversion:</strong> Track how many leads are converting into booked travelers.</li>
          <li><strong>Recent Activity:</strong> Keep a pulse on recent bookings, invoice generations, and upcoming trips departing soon.</li>
        </ul>
        <div className="p-4 bg-[#F7F3EA] rounded-btn mt-4 border border-[#E6DFD1] flex items-center justify-between">
          <span className="font-medium text-[#163E2B]">You are now fully utilizing the Olixora CRM!</span>
          <CheckCircle size={20} className="text-[#FF6F59]" />
        </div>
      </div>
    )
  }
];

export default function UserManual() {
  const [openSection, setOpenSection] = useState('setup');

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20 relative max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-end pb-8 border-b border-[#E6DFD1]">
        <div>
          <span className="eyebrow flex items-center gap-2">
            <BookOpen size={14} className="text-[#FF6F59]" /> Documentation
          </span>
          <h2 className="page-title">CRM User Manual</h2>
          <p className="text-[#2F4C3D] text-sm mt-2 font-medium">The complete A-Z guide to your operational workflow.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Column: Quick Intro */}
        <div className="lg:col-span-4 flex flex-col gap-6 sticky top-8">
          <div className="card-shell">
            <div className="card-core p-8 bg-gradient-to-br from-[#FFFDF9] to-[#F7F3EA] border-[#E6DFD1]">
              <h3 className="text-lg font-bold text-[#163E2B] mb-3">Welcome to Olixora CRM</h3>
              <p className="text-sm text-[#2F4C3D] leading-relaxed mb-6">
                This manual outlines the exact lifecycle of your operations—from initial setup to booking a trip, generating an automated invoice, and viewing high-level analytics.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm font-medium text-[#163E2B]">
                  <div className="w-8 h-8 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30 flex items-center justify-center shrink-0">
                    <span className="text-[#FF6F59] text-xs font-bold">1</span>
                  </div>
                  Configure Brand
                </div>
                <div className="flex items-center gap-3 text-sm font-medium text-[#163E2B]">
                  <div className="w-8 h-8 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30 flex items-center justify-center shrink-0">
                    <span className="text-[#FF6F59] text-xs font-bold">2</span>
                  </div>
                  Ingest Leads
                </div>
                <div className="flex items-center gap-3 text-sm font-medium text-[#163E2B]">
                  <div className="w-8 h-8 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30 flex items-center justify-center shrink-0">
                    <span className="text-[#FF6F59] text-xs font-bold">3</span>
                  </div>
                  Build Trips &amp; Invoice
                </div>
                <div className="flex items-center gap-3 text-sm font-medium text-[#163E2B]">
                  <div className="w-8 h-8 rounded-full bg-[#FFEBE7] border border-[#FF6F59]/30 flex items-center justify-center shrink-0">
                    <span className="text-[#FF6F59] text-xs font-bold">4</span>
                  </div>
                  Analyze Dashboard
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Accordion Sections */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {manualSections.map((section, index) => {
            const isOpen = openSection === section.id;
            
            return (
              <div 
                key={section.id} 
                className={`card-shell transition-all duration-normal overflow-hidden ${isOpen ? 'ring-1 ring-[#163E2B]/20' : ''}`}
                style={{ animationDelay: `${(index + 1) * 100}ms` }}
              >
                <div 
                  className="card-core p-6 cursor-pointer flex items-center justify-between group hover:bg-[#F7F3EA]/60 transition-colors"
                  onClick={() => setOpenSection(isOpen ? '' : section.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${isOpen ? 'bg-[#FFEBE7] border-[#FF6F59]/40' : 'bg-[#F7F3EA] border-[#E6DFD1]'}`}>
                      {section.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-[#163E2B] transition-colors">
                        {section.title}
                      </h3>
                      <p className="text-xs text-[#6B8074] font-medium mt-0.5">{section.description}</p>
                    </div>
                  </div>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-normal text-[#FF6F59] ${isOpen ? 'rotate-180 bg-[#FFEBE7] shadow-sm' : 'group-hover:bg-[#F7F3EA]'}`}>
                    <ChevronDown size={18} />
                  </div>
                </div>

                <div 
                  className={`grid transition-all duration-normal ease-spring ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <div className="p-6 pt-0 mt-2 border-t border-[#E6DFD1]/60">
                      {section.content}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
