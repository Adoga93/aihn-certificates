"use client";

import { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";

interface WebinarRecord {
    id: string;
    webinarId: string;
    webinarName: string;
    webinarBannerImage: string | null;
    certificateType: string;
    eventDescription: string;
    conferenceTheme: string;
    closingText: string;
    presentedBy: string;
    facilitator: string;
    presentationDate: string;
    signatoryName: string;
    signatoryTitle: string;
    signatureImage: string | null;
    signatory2Name: string;
    signatory2Title: string;
    signature2Image: string | null;
    templateId: string;
    contactHours: string;
    createdAt: string;
    allowedEmailCount?: number;
    claimedEmailCount?: number;
}

interface AllowedEmailRecord {
    id: string;
    webinarId: string;
    email: string;
    claimed: boolean;
    claimedAt: string | null;
    certificateId: string | null;
}

const DEFAULT_EVENT_DESCRIPTION =
    "For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition";
const DEFAULT_CONFERENCE_THEME =
    "Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace";
const DEFAULT_CLOSING_TEXT =
    "In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.";

export default function AdminSettings() {
    const [webinars, setWebinars] = useState<WebinarRecord[]>([]);
    const [editingWebinarId, setEditingWebinarId] = useState<string | null>(null);

    // PDC / Webinar Form State
    const [webinarName, setWebinarName] = useState("");
    const [webinarBanner, setWebinarBanner] = useState<string | null>(null);
    const [name, setName] = useState("Ifeyinwa Anya");
    const [title, setTitle] = useState("President, AIHN");
    const [type, setType] = useState("Certificate of Participation");
    const [eventDescription, setEventDescription] = useState(DEFAULT_EVENT_DESCRIPTION);
    const [conferenceTheme, setConferenceTheme] = useState(DEFAULT_CONFERENCE_THEME);
    const [closingText, setClosingText] = useState(DEFAULT_CLOSING_TEXT);
    const [signature, setSignature] = useState<string | null>(null);
    const [name2, setName2] = useState("Dr. Ayodeji-Fapohunda, N. Gloria");
    const [title2, setTitle2] = useState("LOC Chairperson 2026");
    const [signature2, setSignature2] = useState<string | null>(null);
    const [presentedBy, setPresentedBy] = useState("AIHN Education & Training Committee");
    const [facilitator, setFacilitator] = useState("");
    const [presentationDate, setPresentationDate] = useState("2026-11-18");
    const [templateId, setTemplateId] = useState("aihn-pdc");
    const [contactHours, setContactHours] = useState("60 CPD minutes");

    const [loading, setLoading] = useState(false);
    const [previewing, setPreviewing] = useState(false);
    const [saved, setSaved] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const bannerInputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const fileInput2Ref = useRef<HTMLInputElement>(null);

    const [qrCodeUrls, setQrCodeUrls] = useState<Record<string, string>>({});

    // Email Allowlist Modal State
    const [emailModalWebinar, setEmailModalWebinar] = useState<WebinarRecord | null>(null);
    const [allowedEmails, setAllowedEmails] = useState<AllowedEmailRecord[]>([]);
    const [emailsLoading, setEmailsLoading] = useState(false);
    const [emailTextInput, setEmailTextInput] = useState("");
    const [emailUploading, setEmailUploading] = useState(false);
    const [emailStatusMsg, setEmailStatusMsg] = useState<string | null>(null);
    const emailFileInputRef = useRef<HTMLInputElement>(null);

    const openEmailModal = async (w: WebinarRecord) => {
        setEmailModalWebinar(w);
        setEmailTextInput("");
        setEmailStatusMsg(null);
        setEmailsLoading(true);
        try {
            const res = await fetch(`/api/webinars/${w.webinarId}/emails`);
            const data = await res.json();
            if (Array.isArray(data)) setAllowedEmails(data);
        } catch (err) {
            console.error(err);
        } finally {
            setEmailsLoading(false);
        }
    };

    const refreshModalEmails = async (webinarId: string) => {
        const res = await fetch(`/api/webinars/${webinarId}/emails`);
        const data = await res.json();
        if (Array.isArray(data)) setAllowedEmails(data);
        fetchWebinars();
    };

    const handleUploadEmails = async (file?: File | null) => {
        if (!emailModalWebinar) return;
        setEmailUploading(true);
        setEmailStatusMsg(null);
        try {
            const formData = new FormData();
            if (file) formData.append('file', file);
            if (emailTextInput.trim()) formData.append('emails', emailTextInput);

            const res = await fetch(`/api/webinars/${emailModalWebinar.webinarId}/emails`, {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Upload failed');

            setEmailTextInput("");
            if (emailFileInputRef.current) emailFileInputRef.current.value = "";
            setEmailStatusMsg(`Added ${data.added} new email(s) (${data.total} total approved).`);
            await refreshModalEmails(emailModalWebinar.webinarId);
        } catch (err) {
            setEmailStatusMsg(err instanceof Error ? err.message : 'Failed to upload emails');
        } finally {
            setEmailUploading(false);
        }
    };

    const handleResetEmailClaim = async (emailId: string) => {
        if (!emailModalWebinar) return;
        const res = await fetch(`/api/webinars/${emailModalWebinar.webinarId}/emails`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emailId }),
        });
        if (res.ok) {
            await refreshModalEmails(emailModalWebinar.webinarId);
        }
    };

    const handleDeleteAllowedEmail = async (emailId: string) => {
        if (!emailModalWebinar) return;
        const res = await fetch(`/api/webinars/${emailModalWebinar.webinarId}/emails?emailId=${encodeURIComponent(emailId)}`, {
            method: 'DELETE',
        });
        if (res.ok) {
            await refreshModalEmails(emailModalWebinar.webinarId);
        }
    };

    const handleClearAllEmails = async () => {
        if (!emailModalWebinar) return;
        if (!confirm('Remove ALL approved emails for this PDC?')) return;
        const res = await fetch(`/api/webinars/${emailModalWebinar.webinarId}/emails?clearAll=true`, {
            method: 'DELETE',
        });
        if (res.ok) {
            await refreshModalEmails(emailModalWebinar.webinarId);
        }
    };

    const fetchWebinars = () => {
        fetch('/api/webinars')
            .then(res => res.json())
            .then((data: WebinarRecord[] | { error?: string }) => {
                if (Array.isArray(data)) {
                    setFetchError(null);
                    setWebinars(data);
                    data.forEach(w => {
                        const claimUrl = `${window.location.origin}/claim/${w.webinarId}`;
                        QRCode.toDataURL(claimUrl, { width: 200 })
                            .then(url => setQrCodeUrls(prev => ({ ...prev, [w.webinarId]: url })))
                            .catch(console.error);
                    });
                } else if (data && data.error) {
                    setFetchError(data.error);
                }
            })
            .catch(err => {
                console.error(err);
                setFetchError("Unable to load PDCs/webinars. Check database connection.");
            });
    };

    useEffect(() => {
        fetchWebinars();

        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data && !data.error) {
                    setName(data.signatoryName || "Ifeyinwa Anya");
                    setTitle(data.signatoryTitle || "President, AIHN");
                    setType(data.certificateType || "Certificate of Participation");
                    setEventDescription(data.eventDescription || DEFAULT_EVENT_DESCRIPTION);
                    setConferenceTheme(data.conferenceTheme || DEFAULT_CONFERENCE_THEME);
                    setClosingText(data.closingText || DEFAULT_CLOSING_TEXT);
                    setSignature(data.signatureImage || null);
                    setName2(data.signatory2Name || "Dr. Ayodeji-Fapohunda, N. Gloria");
                    setTitle2(data.signatory2Title || "LOC Chairperson 2026");
                    setSignature2(data.signature2Image || null);
                    setPresentedBy(data.presentedBy || "AIHN Education & Training Committee");
                    setFacilitator(data.facilitator || "");
                    setPresentationDate(data.presentationDate || "2026-11-18");
                    setTemplateId(data.templateId || "aihn-pdc");
                    setContactHours(data.contactHours || "60 CPD minutes");
                }
            })
            .catch(console.error);
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSaved(false);
        try {
            const url = editingWebinarId ? `/api/webinars/${editingWebinarId}` : '/api/webinars';
            const method = editingWebinarId ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    webinarName,
                    webinarBannerImage: webinarBanner,
                    signatoryName: name,
                    signatoryTitle: title,
                    certificateType: type,
                    eventDescription,
                    conferenceTheme,
                    closingText,
                    signatureImage: signature,
                    signatory2Name: name2,
                    signatory2Title: title2,
                    signature2Image: signature2,
                    presentedBy,
                    facilitator,
                    presentationDate,
                    templateId,
                    contactHours,
                })
            });
            if (!res.ok) throw new Error("Failed to save PDC / webinar");
            setSaved(true);

            setWebinarName("");
            setWebinarBanner(null);
            setFacilitator("");
            if (editingWebinarId) {
                setEditingWebinarId(null);
            }

            fetchWebinars();
            setTimeout(() => setSaved(false), 3000);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            console.error(err);
            alert("Error saving PDC / webinar");
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (w: WebinarRecord) => {
        setEditingWebinarId(w.webinarId);
        setWebinarName(w.webinarName || "");
        setWebinarBanner(w.webinarBannerImage || null);
        setName(w.signatoryName || "Ifeyinwa Anya");
        setTitle(w.signatoryTitle || "President, AIHN");
        setType(w.certificateType || "Certificate of Participation");
        setEventDescription(w.eventDescription || DEFAULT_EVENT_DESCRIPTION);
        setConferenceTheme(w.conferenceTheme || DEFAULT_CONFERENCE_THEME);
        setClosingText(w.closingText || DEFAULT_CLOSING_TEXT);
        setSignature(w.signatureImage || null);
        setName2(w.signatory2Name || "Dr. Ayodeji-Fapohunda, N. Gloria");
        setTitle2(w.signatory2Title || "LOC Chairperson 2026");
        setSignature2(w.signature2Image || null);
        setPresentedBy(w.presentedBy || "AIHN Education & Training Committee");
        setFacilitator(w.facilitator || "");
        setPresentationDate(w.presentationDate || "2026-11-18");
        setTemplateId(w.templateId || "aihn-pdc");
        setContactHours(w.contactHours || "60 CPD minutes");
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    };

    const cancelEdit = () => {
        setEditingWebinarId(null);
        setWebinarName("");
        setWebinarBanner(null);
        setFacilitator("");
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure? This will permanently delete this PDC/webinar and ALL verification data associated with it!")) return;
        try {
            const res = await fetch(`/api/webinars/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete");
            fetchWebinars();
        } catch (err) {
            console.error(err);
            alert("Error deleting PDC / webinar");
        }
    };

    const handlePreview = async (w?: WebinarRecord) => {
        setPreviewing(true);
        try {
            const payload = w ? {
                webinarName: w.webinarName,
                signatoryName: w.signatoryName,
                signatoryTitle: w.signatoryTitle,
                certificateType: w.certificateType,
                eventDescription: w.eventDescription,
                conferenceTheme: w.conferenceTheme,
                closingText: w.closingText,
                signatureImage: w.signatureImage,
                signatory2Name: w.signatory2Name,
                signatory2Title: w.signatory2Title,
                signature2Image: w.signature2Image,
                presentedBy: w.presentedBy,
                facilitator: w.facilitator,
                presentationDate: w.presentationDate,
                templateId: w.templateId,
                contactHours: w.contactHours,
            } : {
                webinarName: webinarName || "Risk Evaluation and Management - Demystifying Chronic Exposures",
                signatoryName: name,
                signatoryTitle: title,
                certificateType: type,
                eventDescription,
                conferenceTheme,
                closingText,
                signatureImage: signature,
                signatory2Name: name2,
                signatory2Title: title2,
                signature2Image: signature2,
                presentedBy,
                facilitator,
                presentationDate,
                templateId,
                contactHours,
            };
            const res = await fetch('/api/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error("Failed to generate preview");
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank');
        } catch (err) {
            console.error(err);
            alert("Error generating preview");
        } finally {
            setPreviewing(false);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'banner' | 'sig1' | 'sig2') => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const result = event.target?.result as string;
            if (field === 'banner') setWebinarBanner(result);
            if (field === 'sig1') setSignature(result);
            if (field === 'sig2') setSignature2(result);
        };
        reader.readAsDataURL(file);
    };

    return (
        <main className="min-h-screen p-6 sm:p-12 bg-aihn-slate text-aihn-navy">
            <div className="max-w-5xl mx-auto space-y-12">

                {/* Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-t-4 border-t-aihn-blue">
                    <div className="flex items-center gap-4">
                        <img src="/aihn-logo.jpg" alt="AIHN Logo" className="h-12 w-auto object-contain" />
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-aihn-blue">
                                AIHN PDCs &amp; Webinars
                            </h1>
                            <p className="text-sm opacity-70">
                                Association of Industrial Hygienists, Nigeria — Self-Serve Certificate Portal
                            </p>
                        </div>
                    </div>
                </div>

                {/* Active Webinars / PDCs Section */}
                <section>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight mb-1 text-aihn-navy">Active PDCs &amp; Webinars</h2>
                        <p className="opacity-70 mb-6">Share the claim link or QR code with participants to issue AIHN Verified certificates.</p>
                    </div>

                    {fetchError && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-6 text-sm border border-red-200">
                            {fetchError}
                        </div>
                    )}

                    {webinars.length === 0 ? (
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center">
                            <p className="opacity-70">No PDCs or webinars created yet. Create one below or run the sample PDC seed!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {webinars.map(w => (
                                <div key={w.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-aihn-orange flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-aihn-blue/10 text-aihn-blue">
                                                {w.webinarId}
                                            </span>
                                            <span className="text-xs font-semibold text-aihn-orange">
                                                {w.contactHours || "60 CPD minutes"}
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-bold mb-1 text-aihn-navy">{w.webinarName}</h3>
                                        <p className="text-sm opacity-70 mb-2">
                                            Event Date: {w.presentationDate || "Not set"} &bull; Created: {new Date(w.createdAt).toLocaleDateString()}
                                        </p>
                                        <p className="text-xs font-semibold mb-4">
                                            <span className={`inline-block px-2.5 py-1 rounded-full ${(w.allowedEmailCount ?? 0) > 0 ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                                                {(w.allowedEmailCount ?? 0) > 0
                                                    ? `${w.allowedEmailCount} approved email${w.allowedEmailCount === 1 ? '' : 's'} • ${w.claimedEmailCount ?? 0} claimed`
                                                    : 'No attendee emails uploaded yet'}
                                            </span>
                                        </p>
                                        <div className="bg-aihn-slate p-3 rounded-lg break-all text-sm font-mono border border-gray-200 mb-4">
                                            {typeof window !== 'undefined' ? `${window.location.origin}/claim/${w.webinarId}` : `/claim/${w.webinarId}`}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {qrCodeUrls[w.webinarId] && (
                                            <div className="flex flex-col gap-1 items-center">
                                                <img src={qrCodeUrls[w.webinarId]} alt="QR Code" className="w-24 h-24 rounded shadow-sm border border-gray-100" />
                                                <a href={qrCodeUrls[w.webinarId]} download={`AIHN-QR-${w.webinarId}.png`} className="text-[10px] text-aihn-blue hover:underline uppercase tracking-wider font-bold text-center leading-tight">
                                                    Download<br />QR Code
                                                </a>
                                            </div>
                                        )}
                                        <div className="flex flex-col gap-2 w-full">
                                            <button
                                                onClick={() => {
                                                    const url = `${window.location.origin}/claim/${w.webinarId}`;
                                                    if (navigator.clipboard && window.isSecureContext) {
                                                        navigator.clipboard.writeText(url).then(() => alert('Claim link copied!'));
                                                    } else {
                                                        prompt('Copy this link:', url);
                                                    }
                                                }}
                                                className="bg-gray-100 hover:bg-gray-200 text-aihn-navy px-4 py-2 rounded font-medium text-sm transition-colors text-center"
                                            >
                                                Copy Claim Link
                                            </button>
                                            <a
                                                href={`/admin/report/${w.webinarId}`}
                                                className="bg-aihn-blue text-white hover:bg-aihn-navy px-4 py-2 rounded font-bold text-sm transition-colors text-center shadow-sm mt-1"
                                            >
                                                View Report
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => openEmailModal(w)}
                                                className="bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 px-4 py-2 rounded font-bold text-sm transition-colors text-center mt-1"
                                            >
                                                Manage Allowed Emails ({w.allowedEmailCount ?? 0})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handlePreview(w)}
                                                className="bg-aihn-orange/10 hover:bg-aihn-orange/20 text-aihn-orange px-4 py-2 rounded font-bold text-sm transition-colors text-center mt-1"
                                            >
                                                Preview Certificate
                                            </button>
                                            <button
                                                onClick={() => handleEditClick(w)}
                                                className="bg-gray-100 hover:bg-gray-200 text-aihn-navy px-4 py-2 rounded font-medium text-sm transition-colors text-center mt-1"
                                            >
                                                Edit PDC / Webinar
                                            </button>
                                            <button
                                                onClick={() => handleDelete(w.webinarId)}
                                                className="text-xs text-red-500 hover:text-red-700 underline font-medium text-center mt-1 transition-colors"
                                            >
                                                Delete PDC / Webinar
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Create/Edit Webinar Section */}
                <section>
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight mb-2 text-aihn-navy">
                            {editingWebinarId ? `Edit PDC / Webinar: ${webinarName}` : "Create a New PDC / Webinar"}
                        </h2>
                        <p className="opacity-70 mb-6">
                            {editingWebinarId
                                ? "Update the topic, theme, event date, CPD minutes, or signatory overrides for this certificate."
                                : "Configure a new AIHN certificate and generate a unique claim link."}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 space-y-8">

                        {/* 1. Topic / PDC Details */}
                        <div className="space-y-6">
                            <h3 className="text-xl font-bold border-b pb-2 text-aihn-blue">1. PDC / Webinar Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">
                                        PDC / Webinar Topic (Shown in Blue Banner)
                                    </label>
                                    <input
                                        type="text"
                                        value={webinarName}
                                        onChange={(e) => setWebinarName(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                        placeholder="e.g. Risk Evaluation and Management - Demystifying Chronic Exposures"
                                        required
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">
                                        Banner Image (Optional — Shown on Claim Page)
                                    </label>
                                    <div
                                        className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:bg-gray-50 transition-colors"
                                        onClick={() => bannerInputRef.current?.click()}
                                    >
                                        <input
                                            type="file"
                                            ref={bannerInputRef}
                                            className="hidden"
                                            accept=".png,.jpg,.jpeg"
                                            onChange={(e) => handleFileUpload(e, 'banner')}
                                        />
                                        {webinarBanner ? (
                                            <img src={webinarBanner} alt="Banner Preview" className="max-h-32 mx-auto object-cover rounded shadow-sm" />
                                        ) : (
                                            <p className="font-medium text-aihn-navy/70">Click to upload a banner image for the participant claim page...</p>
                                        )}
                                    </div>
                                    {webinarBanner && (
                                        <div className="text-right">
                                            <button type="button" onClick={() => setWebinarBanner(null)} className="text-sm text-red-500 hover:text-red-700">
                                                Remove Banner
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 2. Certificate Template & Text Fields */}
                        <div className="space-y-6 pt-4">
                            <h3 className="text-xl font-bold border-b pb-2 text-aihn-blue">2. Certificate Content &amp; AIHN Settings</h3>
                            <p className="text-sm opacity-70">
                                All text fields below are pre-filled with the AIHN 2026 conference defaults and can be customized per PDC or event.
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">Certificate Title</label>
                                    <input
                                        type="text"
                                        value={type}
                                        onChange={(e) => setType(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">Education Contact Hours (CPD Minutes)</label>
                                    <select
                                        value={contactHours}
                                        onChange={(e) => setContactHours(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20 bg-white"
                                    >
                                        <option value="60 CPD minutes">60 CPD minutes</option>
                                        <option value="90 CPD minutes">90 CPD minutes</option>
                                        <option value="120 CPD minutes">120 CPD minutes</option>
                                        <option value="180 CPD minutes">180 CPD minutes</option>
                                        <option value="240 CPD minutes">240 CPD minutes</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">Event / Presentation Date</label>
                                    <input
                                        type="date"
                                        value={presentationDate}
                                        onChange={(e) => setPresentationDate(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">Presented By (Verification Page)</label>
                                    <input
                                        type="text"
                                        value={presentedBy}
                                        onChange={(e) => setPresentedBy(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                        required
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-sm font-semibold opacity-80 uppercase tracking-wide">
                                        Facilitator(s) — Shown below Blue Topic Banner (one per line)
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder={"e.g. Dr. Jane Doe\nProf. John Smith"}
                                        value={facilitator}
                                        onChange={(e) => setFacilitator(e.target.value)}
                                        className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                    />
                                </div>

                                {/* Primary Signatory */}
                                <div className="space-y-4 col-span-1 md:col-span-2 bg-gray-50 p-6 rounded-xl border border-gray-100 mt-2">
                                    <h4 className="font-bold tracking-tight uppercase opacity-80 text-aihn-blue">Primary Signatory</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold opacity-80">Name</label>
                                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-gray-200 rounded-lg p-3 bg-white" required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold opacity-80">Title</label>
                                            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-gray-200 rounded-lg p-3 bg-white" required />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-sm font-semibold opacity-80">
                                                Signature Image (Optional — built-in signature is used for &ldquo;Ifeyinwa Anya&rdquo; unless overridden)
                                            </label>
                                            <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer bg-white" onClick={() => fileInputRef.current?.click()}>
                                                <input type="file" ref={fileInputRef} className="hidden" accept=".png,.jpg,.jpeg" onChange={(e) => handleFileUpload(e, 'sig1')} />
                                                {signature ? (
                                                    <img src={signature} alt="Sig" className="max-h-16 mx-auto mix-blend-multiply" />
                                                ) : (
                                                    <span className="opacity-60 text-sm">Using built-in AIHN President signature (click to upload override)</span>
                                                )}
                                            </div>
                                            {signature && <button type="button" onClick={() => setSignature(null)} className="text-xs text-red-500 mt-1">Remove Override</button>}
                                        </div>
                                    </div>
                                </div>

                                {/* Secondary Signatory */}
                                <div className="space-y-4 col-span-1 md:col-span-2 bg-gray-50 p-6 rounded-xl border border-gray-100">
                                    <h4 className="font-bold tracking-tight uppercase opacity-80 text-aihn-blue">Secondary Signatory</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold opacity-80">Name</label>
                                            <input type="text" value={name2} onChange={(e) => setName2(e.target.value)} className="w-full border border-gray-200 rounded-lg p-3 bg-white" required />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold opacity-80">Title</label>
                                            <input type="text" value={title2} onChange={(e) => setTitle2(e.target.value)} className="w-full border border-gray-200 rounded-lg p-3 bg-white" required />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-sm font-semibold opacity-80">
                                                Signature Image (Optional — built-in signature is used for &ldquo;Dr. Ayodeji-Fapohunda, N. Gloria&rdquo; unless overridden)
                                            </label>
                                            <div className="border border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer bg-white" onClick={() => fileInput2Ref.current?.click()}>
                                                <input type="file" ref={fileInput2Ref} className="hidden" accept=".png,.jpg,.jpeg" onChange={(e) => handleFileUpload(e, 'sig2')} />
                                                {signature2 ? (
                                                    <img src={signature2} alt="Sig2" className="max-h-16 mx-auto mix-blend-multiply" />
                                                ) : (
                                                    <span className="opacity-60 text-sm">Using built-in LOC Chairperson signature (click to upload override)</span>
                                                )}
                                            </div>
                                            {signature2 && <button type="button" onClick={() => setSignature2(null)} className="text-xs text-red-500 mt-1">Remove Override</button>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 flex flex-col sm:flex-row items-center justify-end gap-4 mt-8 border-t border-gray-100">
                            {saved && <span className="text-green-600 font-medium text-sm">✓ {editingWebinarId ? "Updated" : "Created"} Successfully</span>}

                            {editingWebinarId && (
                                <button
                                    type="button"
                                    onClick={cancelEdit}
                                    className="w-full sm:w-auto bg-gray-100 text-gray-700 px-8 py-3 rounded-lg font-bold hover:bg-gray-200 transition-all"
                                >
                                    Cancel
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => handlePreview()}
                                disabled={previewing}
                                className="w-full sm:w-auto bg-white border-2 border-aihn-blue text-aihn-blue px-8 py-3 rounded-lg font-bold hover:bg-gray-50 transition-all disabled:opacity-50"
                            >
                                {previewing ? "Generating PDF..." : "Preview Certificate"}
                            </button>

                            <button
                                type="submit"
                                disabled={loading || !webinarName}
                                className="w-full sm:w-auto bg-aihn-orange text-white px-8 py-3 rounded-lg font-bold shadow hover:opacity-90 transition-all disabled:opacity-50"
                            >
                                {loading ? "Saving..." : (editingWebinarId ? "Update PDC / Webinar" : "Publish & Generate Link")}
                            </button>
                        </div>
                    </form>
                </section>
            </div>

            {emailModalWebinar && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-aihn-navy">Approved Attendee Emails</h3>
                                <p className="text-sm opacity-70 mt-1">{emailModalWebinar.webinarName} ({emailModalWebinar.webinarId})</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEmailModalWebinar(null)}
                                className="text-gray-400 hover:text-gray-700 font-bold text-xl leading-none px-2 py-1"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="p-6 space-y-5 overflow-y-auto">
                            <div className="bg-aihn-slate p-4 rounded-xl border border-gray-200 space-y-3">
                                <label className="block text-xs font-bold uppercase tracking-wider text-aihn-navy">
                                    Upload CSV / TXT File or Paste Emails (one per line or comma-separated)
                                </label>
                                <input
                                    type="file"
                                    ref={emailFileInputRef}
                                    accept=".csv,.txt"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleUploadEmails(f);
                                    }}
                                    className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-aihn-blue file:text-white hover:file:bg-aihn-navy"
                                />
                                <textarea
                                    rows={3}
                                    value={emailTextInput}
                                    onChange={(e) => setEmailTextInput(e.target.value)}
                                    placeholder={"attendee1@example.com\nattendee2@example.com"}
                                    className="w-full border border-gray-200 rounded-lg p-3 text-sm bg-white outline-none focus:ring-2 focus:ring-aihn-blue/20"
                                />
                                <div className="flex items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        disabled={emailUploading || !emailTextInput.trim()}
                                        onClick={() => handleUploadEmails(null)}
                                        className="bg-aihn-orange text-white px-5 py-2 rounded-lg text-sm font-bold hover:opacity-90 disabled:opacity-50"
                                    >
                                        {emailUploading ? 'Uploading...' : 'Add Pasted Emails'}
                                    </button>
                                    {emailStatusMsg && (
                                        <span className="text-xs font-semibold text-aihn-blue">{emailStatusMsg}</span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-bold uppercase tracking-wider text-aihn-navy">
                                    Approved List ({allowedEmails.length})
                                </h4>
                                {allowedEmails.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleClearAllEmails}
                                        className="text-xs text-red-600 hover:underline font-semibold"
                                    >
                                        Clear All
                                    </button>
                                )}
                            </div>

                            {emailsLoading ? (
                                <p className="text-sm opacity-60 py-4 text-center">Loading emails...</p>
                            ) : allowedEmails.length === 0 ? (
                                <p className="text-sm opacity-60 py-4 text-center">No emails uploaded yet. Participants cannot claim until their email is added.</p>
                            ) : (
                                <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 max-h-64 overflow-y-auto">
                                    {allowedEmails.map((item) => (
                                        <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-sm">
                                            <div className="min-w-0">
                                                <p className="font-medium text-gray-900 truncate">{item.email}</p>
                                                <p className="text-xs text-gray-500">
                                                    {item.claimed ? (
                                                        <span className="text-green-700 font-semibold">
                                                            Claimed {item.claimedAt ? new Date(item.claimedAt).toLocaleDateString() : ''} {item.certificateId ? `(#${item.certificateId})` : ''}
                                                        </span>
                                                    ) : (
                                                        <span className="text-amber-700">Not claimed yet</span>
                                                    )}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {item.claimed && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleResetEmailClaim(item.id)}
                                                        className="text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 px-2.5 py-1 rounded font-semibold"
                                                    >
                                                        Reset
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteAllowedEmail(item.id)}
                                                    className="text-xs text-red-600 hover:underline font-medium"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}
