import { Icon } from "@iconify/react"
import { Button } from "../../components/ui/button"
import { useState, useEffect } from "react";

// Generate unique ticket code
const generateTicketCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'TVBT-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    code += '-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
};

export default function Home() {
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const [cardFlipped, setCardFlipped] = useState(false);
    const [showPaymentFlow, setShowPaymentFlow] = useState(false);
    const [paymentStep, setPaymentStep] = useState(1); // 1: form, 2: account details, 3: order received, 4: view ticket
    const [formData, setFormData] = useState({
        bankName: '',
        senderName: '',
        nickname: ''
    });
    const [ticketData, setTicketData] = useState(null);
    const [showFloatingTicket, setShowFloatingTicket] = useState(false);
    const [showRetrieveTicket, setShowRetrieveTicket] = useState(false);
    const [retrieveCode, setRetrieveCode] = useState('');
    const [retrieveError, setRetrieveError] = useState('');
    const [viewingFriendTicket, setViewingFriendTicket] = useState(false);
    const [myTicketData, setMyTicketData] = useState(null); // Store original ticket when viewing friend's

    // Load ticket data from localStorage on mount
    useEffect(() => {
        const savedTicket = localStorage.getItem('valTicket');
        if (savedTicket) {
            const parsed = JSON.parse(savedTicket);
            setTicketData(parsed);
            setFormData({
                bankName: parsed.bankName || '',
                senderName: parsed.senderName || '',
                nickname: parsed.nickname || ''
            });
        }
    }, []);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!formData.bankName || !formData.senderName || !formData.nickname) return;

        // Send to backend to persist and get generated code back
        try {
            const res = await fetch(`${API_BASE}/api/tickets`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bankName: formData.bankName, senderName: formData.senderName, nickname: formData.nickname })
            });
            if (!res.ok) throw new Error('Failed to create ticket');
            const data = await res.json();
            const ticket = data.ticket;
            localStorage.setItem('valTicket', JSON.stringify(ticket));
            setTicketData(ticket);
            setPaymentStep(2);
        } catch (err) {
            console.error(err);
        }
    };

    const handlePaymentConfirm = async () => {
        // Ensure ticket exists and persist if it doesn't
        try {
            let codeToUse = ticketData?.code;
            if (!codeToUse) {
                // create ticket first
                const res = await fetch(`${API_BASE}/api/tickets`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ bankName: formData.bankName, senderName: formData.senderName, nickname: formData.nickname })
                });
                const data = await res.json();
                setTicketData(data.ticket);
                localStorage.setItem('valTicket', JSON.stringify(data.ticket));
                codeToUse = data.ticket.code;
            }

            // mark as paid on server
            const res2 = await fetch(`${API_BASE}/api/tickets/${codeToUse}/pay`, { method: 'PATCH' });
            if (res2.ok) {
                const { ticket } = await res2.json();
                setTicketData(ticket);
                localStorage.setItem('valTicket', JSON.stringify(ticket));
            }

            setPaymentStep(3);
        } catch (err) {
            console.error(err);
        }
    };

    const handleViewTicket = () => {
        setPaymentStep(4);
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
    };

    const openPaymentFlow = async () => {
        // Reveal the floating ticket on the page (user has clicked the flow)
        setShowFloatingTicket(true);
        // Check if user already has a ticket in localStorage, then verify with server
        const savedTicket = localStorage.getItem('valTicket');
        if (savedTicket) {
            try {
                const parsed = JSON.parse(savedTicket);
                // re-fetch latest from server by code
                const res = await fetch(`${API_BASE}/api/tickets/${parsed.code}`);
                if (res.ok) {
                    const { ticket } = await res.json();
                    setTicketData(ticket);
                    localStorage.setItem('valTicket', JSON.stringify(ticket));
                    // Only show ticket if status is "received", otherwise stay on step 3
                    if (ticket.status === 'received') {
                        setPaymentStep(4);
                    } else {
                        setPaymentStep(3); // Order received but payment pending
                    }
                } else {
                    // fallback to local ticket
                    setTicketData(parsed);
                    if (parsed.status === 'received') {
                        setPaymentStep(4);
                    } else {
                        setPaymentStep(3);
                    }
                }
            } catch (err) {
                const parsed = JSON.parse(savedTicket);
                setTicketData(parsed);
                if (parsed.status === 'received') {
                    setPaymentStep(4);
                } else {
                    setPaymentStep(3);
                }
            }
        } else {
            setPaymentStep(1);
        }
        setShowPaymentFlow(true);
    };

    const closePaymentFlow = () => {
        setShowPaymentFlow(false);
    };

    const handleRetrieveTicket = async (e) => {
        e.preventDefault();
        setRetrieveError('');
        if (!retrieveCode.trim()) return;

        try {
            const res = await fetch(`${API_BASE}/api/tickets/${retrieveCode.trim().toUpperCase()}`);
            if (res.ok) {
                const { ticket } = await res.json();
                
                // If viewing friend's ticket (already have my own ticket), don't save to localStorage
                if (viewingFriendTicket) {
                    setTicketData(ticket);
                } else {
                    // Save to localStorage only when retrieving own ticket
                    setTicketData(ticket);
                    setMyTicketData(ticket);
                    localStorage.setItem('valTicket', JSON.stringify(ticket));
                }
                
                setShowRetrieveTicket(false);
                setRetrieveCode('');
                // Navigate to appropriate step based on status
                if (ticket.status === 'received') {
                    setPaymentStep(4);
                } else {
                    setPaymentStep(3);
                }
            } else {
                setRetrieveError('Ticket not found. Please check your code.');
            }
        } catch (err) {
            setRetrieveError('Error retrieving ticket. Please try again.');
        }
    };

    const viewFriendTicket = () => {
        // Store my ticket before viewing friend's
        setMyTicketData(ticketData);
        setViewingFriendTicket(true);
        setShowRetrieveTicket(true);
        setPaymentStep(1);
    };

    const backToMyTicket = () => {
        // Restore my ticket
        setTicketData(myTicketData);
        setViewingFriendTicket(false);
        setShowRetrieveTicket(false);
        setRetrieveCode('');
        setRetrieveError('');
        // Navigate to appropriate step based on my ticket's status
        if (myTicketData?.status === 'received') {
            setPaymentStep(4);
        } else {
            setPaymentStep(3);
        }
    };

    return (
        <div className="md:px-24 overflow-hidden relative md:flex justify-between items-center min-h-dvh">
        <div className="md:h-screen flex flex-col justify-center  px-5 md:px-0 pt-10 md:pt-0 relative z-30">
                <div className="f-header text-white">
                    Timeless <br />
                    Valentine’s <br />
                    Booth Tour
                </div>
                <div className="md:flex gap-5 space-y-3 md:space-y-0">
                    <button onClick={() => (ticketData?.code ? openPaymentFlow() : setShowFloatingTicket(true))} className="f-sub w-fit flex gap-2 bg-white items-center justify-center rounded-lg px-5 py-3 mt-5 hover:scale-105 transition-transform">
                        <Icon icon="emojione:two-hearts" className="text-red-700" />
                        {ticketData?.code ? 'View My Ticket' : 'Get Ticket'}
                    </button>
                    <button onClick={() => { setCardFlipped(prev => !prev); setShowFloatingTicket(false); }} className="f-sub w-fit flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-3 mt-5 hover:scale-105 transition-transform">
                        <Icon icon="material-symbols:info" className="text-white" />
                        About The Tour
                    </button>
                </div>
            </div>

            <div className="">
                {!showFloatingTicket && (
                    <div className={`absolute bottom-[10vh] md:bottom-auto md:top-auto mx-5 md:mx-0 md:mt-10 p-6 md:p-12 flex flex-col gap-10 md:relative z-30 bg-white rounded-3xl shadow-2xl md:w-lg transform transition-all duration-700 ease-out ${cardFlipped ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-6 scale-95 pointer-events-none'}`} aria-hidden={!cardFlipped}>
                        <div className="absolute -top-14 -right-5 cursor-pointer" >
                            <img src="/drawnCam.png" alt="" className="w-32 md:w-50" />
                        </div>
                        <div className="">
                            <p className="f-sub-card">
                                Hi Love Birds,
                            </p>
                            <br />
                            <p className="f-sub-card">
                                Step into an evening where romance never goes out of style. The Timeless Valentine’s Booth Tour is a charming, love-soaked experience happening at Chaw Tasty Restaurant by 5:00 PM.
                                <br /> <br />A night curated for couples, lovers-to-be, and anyone who believes in meaningful connections.
                            </p>
                            <br />
                            <p className="f-sub-card text-[#D80400]">XOXO, TimelessEvents.ng</p>
                        </div>
                        <button onClick={() => { setCardFlipped(prev => !prev); setShowFloatingTicket(false); }} className="md:hidden f-sub w-fit flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-3 hover:scale-105 transition-transform">

                            Back
                        </button>
                    </div>
                )}

                {/* Ticket */}
                {showFloatingTicket && !ticketData && (
                    <div className="scale-80 md:scale-100 z-30 absolute -bottom-20 md:bottom-0 md:right-32 w-96 perspective h-screen flex items-end  pointer-events-none" aria-hidden="true">
                        <div className="flex-1 relative md:block">
                            <img src="/stickerCH.png" alt="" className="absolute -top-10 md:top-10 -left-14 z-50 w-1/3" />
                            <div className="h-[670px]  ticket bg-white rounded-t-xl overflow-clip">
                                <div className="flex flex-col items-center bg-white py-10 rounded-t-xl">
                                    <p className="f-sub-card">Ticket Admits 1</p>
                                    <p className="f-sub-card">NGN 1000</p>
                                </div>
                                <div className="flex flex-col items-center bg-white py-5 h-full">
                                    <p className="f-header-tick text-center">Timeless <br />
                                        Valentine’s <br />
                                        Booth Tour
                                    </p>
                                    <img src="/lovies.png" alt="" className="w-[300px]" />
                                    <p className="f-sub-tick text-center px-5">
                                        You have three mins to access quality pictures and videos in the booth
                                    </p>

                                    <div className="flex gap-4">
                                        <button onClick={openPaymentFlow} className="pointer-events-auto f-sub w-fit flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-3 mt-5 hover:scale-105 transition-transform">
                                            <Icon icon="solar:cart-bold" className="text-white" />
                                            {ticketData?.code ? 'View My Ticket' : 'Buy Ticket'}
                                        </button>
                                        <button onClick={() => setShowFloatingTicket(false)} className="md:hidden pointer-events-auto f-sub w-fit flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-3 mt-5 hover:scale-105 transition-transform">
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}



                <div className="absolute -bottom-[700px] -left-[48%] md:left-[initial] pointer-events-none  md:top-0 md:right-[-30vw] z-20 w-[800px] md:w-fit ">
                    <img src="/bunch-floating-balloons-isolated.png" alt=" floating balloons" className="float-balloons pointer-events-none select-none" aria-hidden="true" />
                </div>
            </div>

            {showPaymentFlow && (
                <div onClick={closePaymentFlow} className="fixed top-0 w-full bg-black/30 backdrop-blur-sm z-80 h-screen left-0 flex justify-center items-center ">


                    {paymentStep <= 3 && (
                        <div onClick={(e) => e.stopPropagation()} className="mx-5 md:mx-0 bg-white p-5 rounded-lg w-full md:w-sm bg-[url('/patternBG.png')] bg-repeat bg-contain">
                            <div>

                                {paymentStep === 1 && (
                                    <div>
                                        {!showRetrieveTicket ? (
                                            <>
                                                <p className="f-sub-card text-center">Payment identification</p>

                                                <form onSubmit={handleFormSubmit} className="flex flex-col gap-5 mt-5">
                                                    <input type="text" placeholder="Bank Name" value={formData.bankName} onChange={e => setFormData(prev => ({ ...prev, bankName: e.target.value }))} className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white" />
                                                    <input type="text" placeholder="Name Of Sender" value={formData.senderName} onChange={e => setFormData(prev => ({ ...prev, senderName: e.target.value }))} className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white" />
                                                    <input type="text" placeholder="Your Val Nickname" value={formData.nickname} onChange={e => setFormData(prev => ({ ...prev, nickname: e.target.value }))} className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white" />
                                                    <Button type="submit" className="f-sub w-full flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-6 mt-5 hover:scale-105 transition-transform">Make Payment</Button>
                                                </form>

                                                <button onClick={() => setShowRetrieveTicket(true)} className="f-sub text-sm text-center w-full mt-4 text-gray-600 hover:text-black underline">
                                                    Already have a ticket? Enter your code
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <p className="f-sub-card text-center">{viewingFriendTicket ? "View Friend's Ticket" : 'Retrieve Your Ticket'}</p>
                                                <p className="f-sub text-sm text-center text-gray-500 mt-2">
                                                    {viewingFriendTicket 
                                                        ? "Enter your friend's ticket code to view their ticket" 
                                                        : 'Enter your ticket code to access your ticket on this device'}
                                                </p>

                                                <form onSubmit={handleRetrieveTicket} className="flex flex-col gap-5 mt-5">
                                                    <input 
                                                        type="text" 
                                                        placeholder="Enter Ticket Code (e.g. TVBT-XXXX-XXXX)" 
                                                        value={retrieveCode} 
                                                        onChange={e => setRetrieveCode(e.target.value)} 
                                                        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white uppercase" 
                                                    />
                                                    {retrieveError && <p className="text-red-500 text-sm text-center">{retrieveError}</p>}
                                                    <Button type="submit" className="f-sub w-full flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-6 hover:scale-105 transition-transform">
                                                        {viewingFriendTicket ? "View Friend's Ticket" : 'Retrieve Ticket'}
                                                    </Button>
                                                </form>

                                                <button onClick={() => { 
                                                    if (viewingFriendTicket) {
                                                        backToMyTicket();
                                                    } else {
                                                        setShowRetrieveTicket(false); 
                                                        setRetrieveError(''); 
                                                    }
                                                }} className="f-sub text-sm text-center w-full mt-4 text-gray-600 hover:text-black underline">
                                                    {viewingFriendTicket ? 'Back to my ticket' : 'Back to buy new ticket'}
                                                </button>
                                            </>
                                        )}
                                    </div>

                                )}

                            </div>

                            {paymentStep === 2 && (
                                <div>
                                    <p className="f-sub-card text-center">Make Payments to the <br /> following account</p>

                                    <div className="flex flex-col gap-5 mt-5">
                                        <div>
                                            <p className="f-header-tick text-center">
                                                Opay  <br />
                                                9117305218 <br />
                                                Paveun Silas Sonter <br />
                                                NGN 1000
                                            </p>
                                        </div>
                                        <Button onClick={handlePaymentConfirm} className="f-sub w-full flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-6 mt-5 hover:scale-105 transition-transform">I have made payment</Button>
                                    </div>
                                </div>
                            )}

                            {paymentStep === 3 && (
                                <div>
                                    <div className="relative m-auto">
                                        <div className="absolute  w-full flex justify-center -top-20">
                                            <img src="/ddv.png" alt="" className="w-36 md:w-48" />
                                        </div>
                                        <p className="f-header-sm text-center pt-16 md:pt-24">
                                            Order <br />
                                            Received
                                        </p>
                                        <p className="f-sub text-center">Order placed for 1 ticket has <br /> been received</p>

                                        <div className="flex justify-center items-center mt-5">
                                            <div className="flex items-center gap-3 bg-gradient-to-r from-pink-50 to-red-50 border border-pink-200 rounded-lg px-5 py-3 shadow-sm">

                                                <p className="f-sub text-center font-mono tracking-wider text-pink-900">
                                                    {ticketData?.code || 'TVBT-XXXX-XXXX'}
                                                </p>
                                                <button onClick={() => copyToClipboard(ticketData?.code)} className="p-2 hover:bg-pink-100 rounded-md transition-colors cursor-pointer" title="Copy code">
                                                    <Icon icon="solar:copy-bold-duotone" className="size-5 text-pink-600" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {ticketData?.status === 'received' && (
                                        <Button onClick={handleViewTicket} className="f-sub w-full flex gap-2 text-white bg-black items-center justify-center rounded-lg px-5 py-6 mt-5 hover:scale-105 transition-transform">
                                            {viewingFriendTicket ? "View Friend's Ticket" : 'View My Ticket'}
                                        </Button>
                                    )}
                                    
                                    {viewingFriendTicket ? (
                                        <button onClick={backToMyTicket} className="f-sub text-sm text-center w-full mt-3 text-gray-600 hover:text-black underline">
                                            Back to my ticket
                                        </button>
                                    ) : (
                                        <button onClick={viewFriendTicket} className="f-sub text-sm text-center w-full mt-3 text-gray-600 hover:text-black underline">
                                            View a friend's ticket instead
                                        </button>
                                    )}
                                    
                                    <div className="flex items-center gap-2 mt-4 p-3 bg-amber-100 border border-amber-400 rounded-lg">
                                        <Icon icon="solar:danger-triangle-bold" className="text-amber-600 size-5 shrink-0" />
                                        <p className="f-sub text-amber-800 text-sm">
                                            Keep your code safe as it will be needed  to access your ticket
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* My Ticket */}

                    {paymentStep === 4 && (
                        <div className="relative">
                            <div onClick={(e) => e.stopPropagation()} className="scale-80 z-30  md:bottom-0 right-32 w-96 perspective h-screen flex items-end  pointer-events-auto" aria-hidden="false">
                                <div className="flex-1 relative md:block translate-y-16">
                                    <img src="/stickerCH.png" alt="" className="absolute -top-14 -left-14 z-50 w-1/3" />
                                    <div className=" ticket relative bg-white rounded-t-xl overflow-clip">
                                        <div className="flex flex-col items-center bg-white py-10 rounded-t-xl">
                                            <p className="f-sub-card">Ticket Admits</p>
                                            <p className="f-sub-card">{ticketData?.nickname || 'The User Nickname'}</p>
                                        </div>
                                        <div className="flex flex-col items-center  bg-white py-5 ">

                                            <p className="f-header-tick text-center">Timeless <br />
                                                Valentine’s <br />
                                                Booth Tour
                                            </p>
                                            <img src="/lovies.png" alt="" className="w-[300px]" />
                                            <p className="f-sub-tick text-center px-5">
                                                You have three mins to access quality pictures and videos in the booth
                                            </p>


                                        </div>
                                        <div className="bg-black text-white w-full py-4 pb-6 text-center">
                                            <div className="flex m-auto mb-3 w-fit items-center gap-3 bg-gradient-to-r from-pink-50 to-red-50 border border-pink-200 rounded-lg px-5 py-3 shadow-sm">

                                                <p className="f-sub text-center font-mono tracking-wider text-pink-900">
                                                    {ticketData?.code || 'TVBT-XXXX-XXXX'}
                                                </p>
                                                <button onClick={() => copyToClipboard(ticketData?.code)} className="p-2 hover:bg-pink-100 rounded-md transition-colors cursor-pointer" title="Copy code">
                                                    <Icon icon="solar:copy-bold-duotone" className="size-5 text-pink-600" />
                                                </button>
                                            </div>
                                            <p className="f-sub">TimelessEvents.NG</p>
                                            <p className="f-sub">Chaw Tasty Restaurant </p>
                                            
                                            {viewingFriendTicket ? (
                                                <button onClick={backToMyTicket} className="f-sub text-sm mt-3 text-pink-300 hover:text-white underline">
                                                    Back to my ticket
                                                </button>
                                            ) : (
                                                <button onClick={viewFriendTicket} className="f-sub text-sm mt-3 text-pink-300 hover:text-white underline">
                                                    View a friend's ticket
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}