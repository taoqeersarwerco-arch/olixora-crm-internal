import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, Download, AlertCircle, ArrowLeft, RefreshCw, CloudUpload, CheckCircle } from 'lucide-react';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';
import { generateNextInvoiceNumber, uploadInvoice, createInvoiceRecord, updateCustomer } from '../services/api';

// Temporary Mock Config (Will be replaced by DB Settings later)
const MOCK_COMPANY_SETTINGS = {
  logoUrl: 'https://placehold.co/200x80/2b2b2b/ffffff?text=OLIXORA',
  signatureUrl: 'https://placehold.co/150x60/ffffff/2b2b2b?text=Signature',
  website: 'www.olixoratravels.com',
  address: 'Giridih, Jharkhand - 815301',
  terms: 'Full Payment to be made on the 1<sup>st</sup> day or the pickup day. Team Olixora will not compensate or will not be responsible for any issue created/happened due to Nature & Climate changes'
};

const INVOICE_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body>
  <div class="page" id="invoice">
    <style>
      @page { size: A4; margin: 0; }
      * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Outfit',Arial,sans-serif; color:#2b2b2b; -webkit-print-color-adjust:exact; print-color-adjust:exact; background: white; line-height:1.5; }
  .page { width:100%; height: 100%; padding:16mm 16mm; background: white; }
  .top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 20px; }
  .logo { font-size: 28px; font-weight: 700; color: #2b2b2b; }
  .logo img { height:85px; object-fit: contain; }
  .title { text-align:right; }
  .title h1 { font-weight:400; font-size:38px; letter-spacing:10px; margin-bottom: 12px; margin-right: -10px; }
  .meta { font-size:13px; line-height:1.8; display: flex; flex-direction: column; align-items: flex-end; margin-top: 4px; }
  .meta .r { display:flex; gap:10px; justify-content: flex-end; width: 220px; }
  .meta .k { color:#555; text-align: right; flex-grow: 1; }
  .meta .c { width: 10px; text-align: center; }
  .meta .v { width: 90px; text-align: right; color: #2b2b2b; }
  .web { text-align:right; font-size:12px; margin-top:20px; line-height:1.8; color: #444; }
  .bill { margin-top:20px; font-size:13px; line-height:1.8; }
  .bill .h { letter-spacing:1px; color:#555; margin-bottom:12px; text-transform: uppercase; font-size:12px; }
  .bill .name { font-weight:700; font-size:15px; color: #2b2b2b; margin-bottom: 2px; }
  table { width:100%; border-collapse: separate; border-spacing: 0; margin-top:25px; }
  thead th { background:#2b2b2b; color:#fff; font-size:13px; font-weight:600; letter-spacing:1px; padding:16px 20px; text-align:left; text-transform: uppercase; border: none; }
  thead th:first-child { border-top-left-radius: 8px; border-bottom-left-radius: 8px; }
  thead th:last-child { border-top-right-radius: 8px; border-bottom-right-radius: 8px; }
  th.num,td.num { text-align:right; }
  tbody td { padding:20px 20px; font-size:14px; border-bottom:1px solid #eee; }
  .mid { display:flex; justify-content:space-between; gap:40px; margin-top:20px; }
  .pay { padding-top: 10px; }
  .pay .h { font-weight:800; font-size:14px; margin-bottom:10px; text-transform: uppercase; }
  .pay-table { border-collapse: collapse; width: 250px; }
  .pay-table td { border: 1px solid #e3e3e3; padding: 9px 12px; font-size: 13px; }
  .pay-table td:first-child { color: #555; }
  .pay-table td:last-child { color: #2b2b2b; font-weight: 600; text-align: right; }
  .sum { width:45%; }
  .sum .r { display:flex; justify-content:space-between; padding:6px 20px; font-size:14px; font-weight:700; text-transform: uppercase; }
  .sum .r.dark { background:#2b2b2b; color:#fff; border-radius: 8px; margin: 2px 0; }
  .sum .red { color:#d32f2f; }
  .terms { margin-top:40px; font-size:12px; line-height:1.6; color: #333; }
  .terms .h { font-weight:800; margin-bottom:6px; font-size: 14px; }
  .sign { margin-top:30px; text-align:right; }
  .sign img { height:75px; max-width: 220px; object-fit: contain; margin-left: auto; display: block; margin-bottom: 10px; }
  .sign .text-fallback { font-family: 'Brush Script MT', cursive; font-size: 28px; padding-bottom: 8px; }
  .sign .l { border-top:1px solid #2b2b2b; width:160px; margin-left:auto; padding-top:8px; font-weight:800; font-size:13px; text-align:center; }
    </style>
    <div class="top">
      <div class="logo">
        {{#if logoUrl}}
          <img src="{{logoUrl}}" alt="Logo" onerror="this.outerHTML='OLIXORA'" />
        {{else}}
          OLIXORA
        {{/if}}
      </div>
      <div class="title">
        <h1>INVOICE</h1>
        <div class="meta">
          <div class="r"><span class="k">Invoice ID</span><span class="c">:</span><span class="v">{{invoiceId}}</span></div>
          <div class="r"><span class="k">DATED</span><span class="c">:</span><span class="v">{{invoiceDate}}</span></div>
        </div>
        <div class="web"><div>{{companyWebsite}}</div><div>{{companyAddress}}</div></div>
      </div>
    </div>
    <div class="bill">
      <div class="h">INVOICE TO</div>
      <div class="name">{{customerName}}</div>
      <div>{{customerPhone}}</div><div>{{customerEmail}}</div>
    </div>
    <table>
      <thead><tr><th>PACKAGE</th><th class="num">PRICE</th><th class="num">PPL</th><th class="num">TOTAL</th></tr></thead>
      <tbody>
        <tr><td>{{itemName}}</td><td class="num">{{itemPrice}}</td><td class="num">{{itemPpl}}</td><td class="num">{{itemTotal}}</td></tr>
      </tbody>
    </table>
    <div class="mid">
      <div class="pay">
        <div class="h">PAYMENT DETAILS</div>
        <table class="pay-table">
          <tr><td>Paid Amount</td><td>{{amountPaid}}</td></tr>
          <tr><td>Trans. DATE</td><td>{{transDate}}</td></tr>
          <tr><td>PICK-UP</td><td>{{pickup}}</td></tr>
        </table>
      </div>
      <div class="sum">
        <div class="r"><span>DISCOUNT</span><span>{{discount}}</span></div>
        <div class="r dark"><span>SUB TOTAL</span><span>{{subTotal}}</span></div>
        <div class="r"><span>AMOUNT PAID</span><span class="red">{{amountPaid}}</span></div>
        <div class="r dark"><span>REMAINING DUE</span><span>{{remainingDue}}</span></div>
        <div class="r"><span>DUE DATE</span><span class="red">{{dueDate}}</span></div>
      </div>
    </div>
    <div class="terms"><div class="h">Terms &amp; Conditions</div><div>{{termsTextRaw}}</div></div>
    <div class="sign">
      {{#if signatureUrl}}
        <img src="{{signatureUrl}}" alt="Signature" onerror="this.outerHTML='<div class=\\'text-fallback\\'>C.E.O. Olixora</div>'" />
      {{else}}
        <div class="text-fallback">C.E.O. Olixora</div>
      {{/if}}
      <div class="l">C.E.O. Olixora</div>
    </div>
  </div>
</body>
</html>
`;

// Simple safe templating engine
function renderTemplate(template, data) {
  // Basic HTML escaping
  const escapeHTML = (str) => {
    if (!str) return '—'; // Default placeholder
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  let html = template;
  
  // Handle simple if/else blocks for images
  html = html.replace(/{{#if (\w+)}}([\s\S]*?){{else}}([\s\S]*?){{\/if}}/g, (match, key, ifTrue, ifFalse) => {
    return data[key] ? ifTrue : ifFalse;
  });
  
  html = html.replace(/{{#if (\w+)}}([\s\S]*?){{\/if}}/g, (match, key, ifTrue) => {
    return data[key] ? ifTrue : '';
  });

  // Replace variables safely
  Object.keys(data).forEach(key => {
    const value = (key.includes('Url') || key.includes('Raw')) ? (data[key] || '') : escapeHTML(data[key]);
    const regex = new RegExp(`{{${key}}}`, 'g');
    html = html.replace(regex, value);
  });

  return html;
}

// Error Boundary for the Modal
class InvoiceErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/60">
          <div className="bg-white p-6 rounded-xl max-w-sm w-full text-center shadow-xl">
            <AlertCircle size={40} className="text-danger mx-auto mb-4" />
            <h3 className="text-lg font-bold text-ink mb-2">Invoice Module Unavailable</h3>
            <p className="text-sm text-ink-soft mb-4">An internal error occurred. The module has been safely isolated so you can continue using the CRM.</p>
            <button onClick={this.props.onClose} className="btn-primary w-full">Close</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function InvoiceGeneratorInner({ onClose, customers, trips }) {
  const { showAlert } = useDialog();
  const { settings } = useCompanySettings();
  const [view, setView] = useState('form'); // 'form' | 'preview'
  const [isPdfReady, setIsPdfReady] = useState(false);
  const iframeRef = useRef(null);

  // Config State
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [logoBase64, setLogoBase64] = useState(MOCK_COMPANY_SETTINGS.logoUrl);
  const [signatureBase64, setSignatureBase64] = useState(MOCK_COMPANY_SETTINGS.signatureUrl);

  useEffect(() => {
    generateNextInvoiceNumber()
      .then(num => setInvoiceNumber(num))
      .catch(err => {
        console.error("Failed to fetch invoice number", err);
        setInvoiceNumber(`INV-${Math.floor(Math.random() * 90000) + 10000}`); // fallback
      });
  }, []);

  useEffect(() => {
    if (settings) {
      if (settings.logo_url) setLogoBase64(settings.logo_url);
      if (settings.signature_url) setSignatureBase64(settings.signature_url);
    }
  }, [settings]);

  const handleImageUpload = (e, setter) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [form, setForm] = useState({
    price: 0,
    ppl: 1,
    discount: 0,
    amountPaid: 0,
    transDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    dueDateTbc: false,
    pickup: ''
  });

  const [validationErrors, setValidationErrors] = useState([]);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [currentTemplateData, setCurrentTemplateData] = useState(null);
  
  // Phase 4: Button Workflow States
  const [isSaving, setIsSaving] = useState(false);
  const [isSavedToCloud, setIsSavedToCloud] = useState(false);
  const [savedPdfUrl, setSavedPdfUrl] = useState(null);

  // Derived Customer
  const selectedCustomer = customers?.find(c => c.id === selectedCustomerId) || null;
  const selectedTrip = selectedCustomer ? trips?.find(t => t.id === selectedCustomer.interested_trip_id) : null;

  // Math calculated in integer paise
  const lineTotalPaise = Math.round((form.price * 100) * form.ppl);
  const discountPaise = Math.round(form.discount * 100);
  const subTotalPaise = lineTotalPaise - discountPaise;
  const amountPaidPaise = Math.round(form.amountPaid * 100);
  const remainingDuePaise = subTotalPaise - amountPaidPaise;

  const formatINR = (paise) => '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const toDDMMYYYY = iso => iso ? iso.split('-').reverse().join('/') : '—';

  // Load html2pdf script dynamically
  useEffect(() => {
    if (!document.getElementById('html2pdf-script')) {
      const script = document.createElement('script');
      script.id = 'html2pdf-script';
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.async = true;
      script.onload = () => setIsPdfReady(true);
      script.onerror = () => {
        console.error("Failed to load html2pdf");
        setIsPdfReady(false);
      };
      document.body.appendChild(script);
    } else if (window.html2pdf) {
      setIsPdfReady(true);
    }
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      setForm(prev => ({
        ...prev,
        price: selectedCustomer.total_amount ? Math.round(selectedCustomer.total_amount / (selectedCustomer.group_size || 1)) : 0,
        ppl: selectedCustomer.group_size || 1,
        amountPaid: selectedCustomer.amount_paid || 0,
      }));
    }
  }, [selectedCustomerId]);

  const validate = () => {
    const errors = [];
    if (!selectedCustomer) errors.push("Please select a customer.");
    if (form.price < 0) errors.push("Price cannot be negative.");
    if (form.ppl < 1) errors.push("Number of people must be at least 1.");
    if (discountPaise > lineTotalPaise) errors.push("Discount cannot exceed line total.");
    if (amountPaidPaise > subTotalPaise) errors.push("Amount paid cannot exceed sub total (no overpayments allowed).");
    if (new Date(form.dueDate) < new Date(form.transDate)) errors.push("Due date cannot be before transaction date.");
    
    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handlePreview = () => {
    if (!validate()) return;
    
    const templateData = {
      companyName: settings?.company_name || 'Olixora',
      companyWebsite: settings?.company_website || MOCK_COMPANY_SETTINGS.website,
      companyAddress: settings?.company_address || MOCK_COMPANY_SETTINGS.address,
      termsTextRaw: settings?.terms_text || MOCK_COMPANY_SETTINGS.terms,
      logoUrl: logoBase64,
      signatureUrl: signatureBase64,
      invoiceId: invoiceNumber || `INV-${Math.floor(Math.random() * 90000) + 10000}`,
      invoiceDate: toDDMMYYYY(form.transDate),
      customerName: selectedCustomer.name || '—',
      customerPhone: selectedCustomer.phone || '—',
      customerEmail: selectedCustomer.email || '—',
      itemName: selectedTrip ? selectedTrip.name : (selectedCustomer.trip || 'Tour Package'),
      itemPrice: formatINR(form.price * 100),
      itemPpl: form.ppl,
      itemTotal: formatINR(lineTotalPaise),
      discount: formatINR(discountPaise),
      subTotal: formatINR(subTotalPaise),
      amountPaid: formatINR(amountPaidPaise),
      remainingDue: formatINR(remainingDuePaise),
      transDate: toDDMMYYYY(form.transDate),
      pickup: form.pickup || '—',
      dueDate: form.dueDateTbc ? 'To be confirmed' : toDDMMYYYY(form.dueDate),
    };

    const rawHtml = renderTemplate(INVOICE_TEMPLATE, templateData);
    setGeneratedHtml(rawHtml);
    setCurrentTemplateData(templateData);
    setView('preview');
  };

  const finalizeAndSaveInvoice = async () => {
    if (!iframeRef.current || !window.html2pdf || !selectedCustomer || !currentTemplateData) {
      return;
    }

    try {
      setIsSaving(true);
      const element = iframeRef.current.contentDocument.getElementById('invoice');
      if(!element) {
        throw new Error("Invoice element not found in iframe");
      }
      
      const customerName = selectedCustomer?.name || 'Unknown';
      const dynamicFilename = `Olixora Invoice - ${invoiceNumber} (${customerName}).pdf`;
      
      const opt = {
        margin: 0,
        filename: dynamicFilename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // 1. Generate Blob instead of downloading directly
      const pdfBlob = await window.html2pdf().set(opt).from(element).output('blob');
      const pdfFile = new File([pdfBlob], dynamicFilename, { type: 'application/pdf' });

      // 2. Upload to storage
      const publicUrl = await uploadInvoice(pdfFile, selectedCustomer.id);
      
      // 3. Save to Invoices table
      const lineTotalPaise = form.price * form.ppl * 100;
      const discountPaise = form.discount * 100;
      const subTotalPaise = lineTotalPaise - discountPaise;
      
      await createInvoiceRecord({
        invoice_number: invoiceNumber,
        customer_id: selectedCustomer.id,
        trip_id: selectedTrip ? selectedTrip.id : null,
        invoice_date: new Date(form.transDate).toISOString(),
        amount_total: subTotalPaise,
        pdf_url: publicUrl,
        snapshot: currentTemplateData
      });

      // 4. Update Customer record directly
      await updateCustomer(selectedCustomer.id, { invoice_pdf_url: publicUrl });

      // 5. Done! Update UI state
      setSavedPdfUrl(publicUrl);
      setIsSavedToCloud(true);
      showAlert("Success", "Invoice finalized, saved to cloud, and linked to customer!", "success");
      
    } catch (err) {
      console.error("PDF Generation/Save failed", err);
      showAlert("Save Failed", "Could not finalize and upload invoice. " + err.message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const downloadSavedInvoice = () => {
    if (!iframeRef.current || !window.html2pdf) {
      iframeRef.current?.contentWindow?.print();
      return;
    }
    const element = iframeRef.current.contentDocument.getElementById('invoice');
    const customerName = selectedCustomer?.name || 'Unknown';
    const dynamicFilename = `Olixora Invoice - ${invoiceNumber} (${customerName}).pdf`;
    const opt = {
      margin: 0,
      filename: dynamicFilename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    window.html2pdf().set(opt).from(element).save();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="modal-backdrop" onClick={onClose} />
      
      <div className="modal-panel w-full max-w-4xl max-h-[95vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-border bg-white z-10 shrink-0">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              {view === 'form' ? 'Generate New Invoice' : 'Preview Invoice'}
            </h2>
            <p className="text-xs text-ink-soft mt-0.5">
              {view === 'form' ? 'Enter details to preview the invoice.' : 'Review before generating. (Snapshot pending)'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-ink-soft hover:bg-surface-alt rounded-full active:scale-95 transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-surface-alt relative p-6">
          
          {view === 'form' ? (
            <div className="max-w-2xl mx-auto flex flex-col gap-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="input-label">Company Logo (PNG/JPG)</label>
                  <input type="file" accept="image/png, image/jpeg" onChange={e => handleImageUpload(e, setLogoBase64)} className="input-field text-xs" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Authorised Signature (PNG/JPG)</label>
                  <input type="file" accept="image/png, image/jpeg" onChange={e => handleImageUpload(e, setSignatureBase64)} className="input-field text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="input-label">Invoice Number</label>
                  <input type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="input-field" placeholder="e.g. INV-10001" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Select Customer</label>
                  <select 
                    value={selectedCustomerId} 
                    onChange={e => setSelectedCustomerId(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    <option value="">— Select a customer —</option>
                    {customers?.map(c => (
                      <option key={c.id} value={c.id}>{c.name} {c.invoice_number ? `(${c.invoice_number})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedCustomer && (
                <div className="bg-white border border-border rounded-xl p-4 text-sm grid grid-cols-2 gap-y-3">
                  <div className="flex flex-col"><span className="text-ink-muted text-xs font-semibold">Name</span><span className="font-medium text-ink">{selectedCustomer.name}</span></div>
                  <div className="flex flex-col"><span className="text-ink-muted text-xs font-semibold">Contact</span><span className="font-medium text-ink">{selectedCustomer.phone || '—'}</span></div>
                  <div className="flex flex-col"><span className="text-ink-muted text-xs font-semibold">Email</span><span className="font-medium text-ink">{selectedCustomer.email || '—'}</span></div>
                  <div className="flex flex-col"><span className="text-ink-muted text-xs font-semibold">Trip</span><span className="font-medium text-ink">{selectedTrip?.name || '—'}</span></div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="input-label">Price per person (₹)</label>
                  <input type="number" min="0" value={form.price} onChange={e => setForm({...form, price: +e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">No. of people</label>
                  <input type="number" min="1" value={form.ppl} onChange={e => setForm({...form, ppl: +e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Discount (₹)</label>
                  <input type="number" min="0" value={form.discount} onChange={e => setForm({...form, discount: +e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Amount Paid (₹)</label>
                  <input type="number" min="0" value={form.amountPaid} onChange={e => setForm({...form, amountPaid: +e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Transaction Date</label>
                  <input type="date" value={form.transDate} onChange={e => setForm({...form, transDate: e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <label className="input-label mb-0">Due Date</label>
                    <label className="flex items-center gap-1 text-xs text-ink-muted cursor-pointer">
                      <input type="checkbox" checked={form.dueDateTbc} onChange={e => setForm({...form, dueDateTbc: e.target.checked})} className="cursor-pointer" />
                      To be confirmed
                    </label>
                  </div>
                  <input type="date" value={form.dueDate} disabled={form.dueDateTbc} onChange={e => setForm({...form, dueDate: e.target.value})} className={`input-field ${form.dueDateTbc ? 'opacity-50 cursor-not-allowed' : ''}`} />
                </div>
                <div className="flex flex-col gap-2 col-span-2">
                  <label className="input-label">Pick-up Location</label>
                  <input type="text" value={form.pickup} onChange={e => setForm({...form, pickup: e.target.value})} placeholder="e.g. Srinagar Airport" className="input-field" />
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-white border border-border rounded-xl p-5 mt-2">
                <div className="flex justify-between py-2 text-sm text-ink-soft border-b border-border">
                  <span>Line Total</span>
                  <span className="font-semibold text-ink">{formatINR(lineTotalPaise)}</span>
                </div>
                <div className="flex justify-between py-2 text-sm text-ink-soft border-b border-border">
                  <span>Sub Total</span>
                  <span className="font-semibold text-ink">{formatINR(subTotalPaise)}</span>
                </div>
                <div className="flex justify-between py-2 mt-1">
                  <span className="font-bold text-ink">Remaining Due</span>
                  <span className={`font-bold ${remainingDuePaise < 0 ? 'text-danger' : 'text-accent'}`}>
                    {formatINR(remainingDuePaise)}
                  </span>
                </div>
              </div>
              
              {validationErrors.length > 0 && (
                <div className="bg-danger/10 text-danger p-4 rounded-xl text-sm flex flex-col gap-1">
                  <div className="font-bold flex items-center gap-2"><AlertCircle size={16} /> Validation Errors</div>
                  <ul className="list-disc pl-6">
                    {validationErrors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center bg-surface-alt">
              {/* Iframe Sandbox for CSS Isolation */}
              <div className="w-full max-w-[210mm] bg-white shadow-2xl mx-auto h-[600px] rounded overflow-hidden">
                <iframe 
                  ref={iframeRef}
                  srcDoc={generatedHtml}
                  className="w-full h-full border-none"
                  title="Invoice Preview"
                />
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-8 py-4 border-t border-border bg-white flex justify-end gap-3 shrink-0">
          {view === 'form' ? (
             <button 
               onClick={handlePreview} 
               disabled={!selectedCustomer || validationErrors.length > 0}
               className="btn-primary w-full md:w-auto !px-5 !py-2.5 text-xs uppercase tracking-wider"
             >
               <FileText size={16} /> Preview Invoice
             </button>
          ) : (
             <div className="flex justify-between w-full items-center">
                <button onClick={() => setView('form')} className="btn-secondary !px-4 !py-2 text-xs" disabled={isSaving || isSavedToCloud}>
                  <ArrowLeft size={16} /> Edit Details
                </button>
                <div className="flex items-center gap-3">
                  {!isPdfReady && <div className="text-xs text-amber-700 font-semibold flex items-center">PDF engine unavailable</div>}
                  
                  {!isSavedToCloud ? (
                    <button 
                      onClick={finalizeAndSaveInvoice}
                      disabled={!isPdfReady || isSaving}
                      className="btn-primary !px-5 !py-2 text-xs uppercase tracking-wider"
                    >
                      <CloudUpload size={16} className={isSaving ? 'animate-pulse' : ''} /> 
                      {isSaving ? 'Saving to Cloud...' : 'Finalize & Save Invoice'}
                    </button>
                  ) : (
                    <button 
                      onClick={downloadSavedInvoice}
                      className="btn-success !px-5 !py-2 text-xs uppercase tracking-wider"
                    >
                      <Download size={16} /> 
                      Download PDF Copy
                    </button>
                  )}
                </div>
             </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function InvoiceGenerator({ isOpen, onClose, customers, trips }) {
  if (!isOpen) return null;
  return (
    <InvoiceErrorBoundary onClose={onClose}>
      <InvoiceGeneratorInner onClose={onClose} customers={customers} trips={trips} />
    </InvoiceErrorBoundary>
  );
}
