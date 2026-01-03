import React, { useState, useRef, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useToast } from '@/hooks/use-toast';
import { Client, Payment, Department, Activity } from '@/types/crm';
import { 
  Phone, Mail, MessageCircle, Send, Eye, FileText, Clock, User, ChevronDown, ChevronUp, 
  Upload, Mic, Square, CheckCircle, Printer
} from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const FinanceModule: React.FC = () => {
  const { clients, updateClient, addNotification, currentUser, users, leads, updateLead, transferClient, addFinanceClearance, cashFlows, addCashFlow } = useApp();
  const { toast } = useToast();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showExcessModal, setShowExcessModal] = useState(false);
  const [showOtherIncomeModal, setShowOtherIncomeModal] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [showDetailView, setShowDetailView] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastPayment, setLastPayment] = useState<Payment | null>(null);
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(true);
  const [showMoneyInBreakdown, setShowMoneyInBreakdown] = useState(false);
  const [showMoneyOutBreakdown, setShowMoneyOutBreakdown] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Form states
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [excessAmount, setExcessAmount] = useState('');
  const [excessDescription, setExcessDescription] = useState('');
  const [otherIncomeAmount, setOtherIncomeAmount] = useState('');
  const [otherIncomeSource, setOtherIncomeSource] = useState('');
  const [otherIncomeDescription, setOtherIncomeDescription] = useState('');

  // Filter clients for Finance department - show all clients in Finance department
  const financeClients = clients.filter(c => c.currentDepartment === 'Finance');
  const departmentUsers = users.filter(u => u.department === transferDept && u.status === 'active');

  // Calculate monthly cash flows from cashFlows state
  const monthlyInflows = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    return cashFlows.filter(cf => {
      const cfDate = new Date(cf.date);
      return cf.type === 'inflow' && cfDate.getMonth() === currentMonth && cfDate.getFullYear() === currentYear;
    });
  }, [cashFlows]);

  const monthlyOutflows = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    return cashFlows.filter(cf => {
      const cfDate = new Date(cf.date);
      return cf.type === 'outflow' && cfDate.getMonth() === currentMonth && cfDate.getFullYear() === currentYear;
    });
  }, [cashFlows]);

  const totalMonthlyIncome = monthlyInflows.reduce((sum, cf) => sum + cf.amount, 0);
  const totalMonthlyExpense = monthlyOutflows.reduce((sum, cf) => sum + cf.amount, 0);

  // Group by daily for breakdown
  const dailyInflows = useMemo(() => {
    const grouped: { [date: string]: { total: number; items: typeof monthlyInflows } } = {};
    monthlyInflows.forEach(cf => {
      const dateKey = new Date(cf.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!grouped[dateKey]) grouped[dateKey] = { total: 0, items: [] };
      grouped[dateKey].total += cf.amount;
      grouped[dateKey].items.push(cf);
    });
    return Object.entries(grouped).sort((a, b) => new Date(b[1].items[0].date).getTime() - new Date(a[1].items[0].date).getTime());
  }, [monthlyInflows]);

  const dailyOutflows = useMemo(() => {
    const grouped: { [date: string]: { total: number; items: typeof monthlyOutflows } } = {};
    monthlyOutflows.forEach(cf => {
      const dateKey = new Date(cf.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      if (!grouped[dateKey]) grouped[dateKey] = { total: 0, items: [] };
      grouped[dateKey].total += cf.amount;
      grouped[dateKey].items.push(cf);
    });
    return Object.entries(grouped).sort((a, b) => new Date(b[1].items[0].date).getTime() - new Date(a[1].items[0].date).getTime());
  }, [monthlyOutflows]);

  const getLead = (client: Client) => leads.find(l => l.id === client.leadId);

  const getClientSummary = (client: Client) => {
    const lead = getLead(client);
    const activities = lead?.activities || [];
    return activities.slice(-3).map(a => a.content).join(' | ') || 'No activity recorded yet.';
  };

  const getDaysOnQueue = (date?: Date) => {
    if (!date) return 0;
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - new Date(date).getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const resetForms = () => {
    setPaymentAmount('');
    setPaymentMethod('');
    setPaymentDate('');
    setPaymentDescription('');
    setRefundAmount('');
    setRefundReason('');
    setExcessAmount('');
    setExcessDescription('');
    setOtherIncomeAmount('');
    setOtherIncomeSource('');
    setOtherIncomeDescription('');
  };

  const generateReceiptNo = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `FCG-${year}${month}-${random}`;
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !paymentAmount || !paymentMethod) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    const amount = parseFloat(paymentAmount);
    const newPayment: Payment = {
      id: Date.now().toString(),
      amount,
      method: paymentMethod as Payment['method'],
      date: new Date(paymentDate || Date.now()),
      description: paymentDescription || 'Payment received',
    };

    updateClient(selectedClient.id, {
      payments: [...selectedClient.payments, newPayment],
      amountPaid: selectedClient.amountPaid + amount,
      balance: selectedClient.balance - amount,
      lastActivity: new Date(),
    });

    // Add to cashFlows for Monthly Money In tracking
    addCashFlow({
      type: 'inflow',
      name: selectedClient.name,
      description: paymentDescription || 'Client Payment',
      amount,
      paymentMode: (paymentMethod === 'Cheque/Draft' ? 'Cheques' : paymentMethod === 'Multiple Methods' ? 'Others' : paymentMethod) as 'Cash' | 'Cheques' | 'Bank Transfer' | 'POS' | 'Others',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo: generateReceiptNo(),
      clientId: selectedClient.id,
      clientEmail: selectedClient.email,
      clientBalance: selectedClient.balance - amount,
      amountPaid: selectedClient.amountPaid + amount,
    });

    setSelectedClient(prev => prev ? {
      ...prev,
      payments: [...prev.payments, newPayment],
      amountPaid: prev.amountPaid + amount,
      balance: prev.balance - amount,
    } : null);

    setLastPayment(newPayment);
    toast({ title: 'Payment recorded successfully!' });
    setShowPaymentModal(false);
    setShowReceipt(true);
    resetForms();
  };

  const handleRecordRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !refundAmount) {
      toast({ title: 'Error', description: 'Please enter refund amount', variant: 'destructive' });
      return;
    }

    const amount = parseFloat(refundAmount);
    const newPayment: Payment = {
      id: Date.now().toString(),
      amount: -amount,
      method: 'Bank Transfer',
      date: new Date(),
      description: `Refund: ${refundReason || 'Client refund'}`,
    };

    updateClient(selectedClient.id, {
      payments: [...selectedClient.payments, newPayment],
      amountPaid: selectedClient.amountPaid - amount,
      balance: selectedClient.balance + amount,
      lastActivity: new Date(),
    });

    // Add to cashFlows as outflow for Monthly Money Out tracking
    addCashFlow({
      type: 'outflow',
      name: selectedClient.name,
      description: `Refund: ${refundReason || 'Client refund'}`,
      amount,
      paymentMode: 'Bank Transfer',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo: generateReceiptNo(),
      clientId: selectedClient.id,
      clientEmail: selectedClient.email,
    });

    setSelectedClient(prev => prev ? {
      ...prev,
      payments: [...prev.payments, newPayment],
      amountPaid: prev.amountPaid - amount,
      balance: prev.balance + amount,
    } : null);

    toast({ title: 'Refund recorded successfully!' });
    setShowRefundModal(false);
    resetForms();
  };

  const handleRecordExcess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !excessAmount) {
      toast({ title: 'Error', description: 'Please enter excess amount', variant: 'destructive' });
      return;
    }

    const amount = parseFloat(excessAmount);
    const newPayment: Payment = {
      id: Date.now().toString(),
      amount,
      method: 'Bank Transfer',
      date: new Date(),
      description: `Excess Payment: ${excessDescription || 'Overpayment recorded'}`,
    };

    updateClient(selectedClient.id, {
      payments: [...selectedClient.payments, newPayment],
      amountPaid: selectedClient.amountPaid + amount,
      balance: selectedClient.balance - amount,
      lastActivity: new Date(),
    });

    // Add to cashFlows as inflow for Monthly Money In tracking
    addCashFlow({
      type: 'inflow',
      name: selectedClient.name,
      description: `Excess Payment: ${excessDescription || 'Overpayment recorded'}`,
      amount,
      paymentMode: 'Bank Transfer',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo: generateReceiptNo(),
      clientId: selectedClient.id,
      clientEmail: selectedClient.email,
      clientBalance: selectedClient.balance - amount,
      amountPaid: selectedClient.amountPaid + amount,
    });

    setSelectedClient(prev => prev ? {
      ...prev,
      payments: [...prev.payments, newPayment],
      amountPaid: prev.amountPaid + amount,
      balance: prev.balance - amount,
    } : null);

    toast({ title: 'Excess payment recorded!' });
    setShowExcessModal(false);
    resetForms();
  };

  const handleRecordOtherIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otherIncomeAmount || !otherIncomeSource) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    const amount = parseFloat(otherIncomeAmount);

    // Try to find matching client by name (case-insensitive)
    const matchedClient = clients.find(c => 
      c.name.toLowerCase().trim() === otherIncomeSource.toLowerCase().trim()
    );

    // Add to cashFlows for Monthly Money In tracking
    addCashFlow({
      type: 'inflow',
      name: otherIncomeSource,
      description: otherIncomeDescription || `Other Income: ${otherIncomeSource}`,
      amount,
      paymentMode: 'Others',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo: generateReceiptNo(),
      clientId: matchedClient?.id,
      clientEmail: matchedClient?.email,
      amountPaid: matchedClient ? (matchedClient.amountPaid || 0) + amount : amount,
    });

    // Update client's amountPaid and balance if matched
    if (matchedClient) {
      updateClient(matchedClient.id, {
        amountPaid: (matchedClient.amountPaid || 0) + amount,
        balance: matchedClient.balance - amount,
      });
    }

    toast({ 
      title: 'Other income recorded!', 
      description: `₦${amount.toLocaleString()} from ${otherIncomeSource}${matchedClient ? ' (matched to existing client)' : ''}` 
    });
    setShowOtherIncomeModal(false);
    resetForms();
  };

  const handleEmailInvoice = () => {
    if (!selectedClient) {
      toast({ title: 'Error', description: 'Please select a client first', variant: 'destructive' });
      return;
    }

    const subject = encodeURIComponent(`Invoice ${selectedClient.invoiceNo} - Fly Connect Global`);
    const body = encodeURIComponent(
      `Dear ${selectedClient.name},\n\n` +
      `Please find your invoice details below:\n\n` +
      `Invoice No: ${selectedClient.invoiceNo}\n` +
      `Package: ${selectedClient.package}\n` +
      `Total Amount: ₦${selectedClient.packageAmount.toLocaleString()}\n` +
      `Amount Paid: ₦${selectedClient.amountPaid.toLocaleString()}\n` +
      `Balance: ₦${selectedClient.balance.toLocaleString()}\n\n` +
      `Thank you for choosing Fly Connect Global.\n\n` +
      `Best regards,\nFly Connect Global Team`
    );

    window.open(`mailto:${selectedClient.email}?subject=${subject}&body=${body}`);
    toast({ title: 'Email client opened', description: `Sending invoice to ${selectedClient.email}` });
  };

  const handleFinanceClearance = () => {
    if (!selectedClient) return;
    
    // Use the new multi-tick clearance system
    const transferNumber = selectedClient.financeTransferCount || 1;
    const existingClearances = selectedClient.financeClearances || [];
    
    // Check if this transfer has already been cleared
    if (existingClearances.some(c => c.transferNumber === transferNumber)) {
      toast({ title: 'Already Cleared', description: `Transfer #${transferNumber} has already been verified.`, variant: 'destructive' });
      return;
    }
    
    addFinanceClearance(selectedClient.id, transferNumber, `Payment verified for transfer #${transferNumber}`);
    
    setSelectedClient(prev => prev ? {
      ...prev,
      financeCleared: true,
      financeClearedAt: new Date(),
      financeClearedBy: currentUser?.name,
      financeClearances: [...(prev.financeClearances || []), {
        id: Date.now().toString(),
        clearedAt: new Date(),
        clearedBy: currentUser?.name || 'Unknown',
        transferNumber,
      }],
    } : null);
    
    toast({ title: 'Client cleared/verified successfully!', description: `Finance clearance #${transferNumber} recorded.` });
  };

  const handleTransfer = () => {
    if (!transferDept || !selectedClient) {
      toast({ title: 'Error', description: 'Please select a department', variant: 'destructive' });
      return;
    }
    
    transferClient(selectedClient.id, transferDept);
    addNotification({
      type: 'client',
      message: `Client ${selectedClient.name} transferred to ${transferDept}${transferUserId ? ` - ${users.find(u => u.id === transferUserId)?.name}` : ''}`,
      read: false,
      targetModule: transferDept.toLowerCase().replace(/ /g, '-'),
      targetId: selectedClient.id,
      userId: transferUserId || undefined,
    });
    toast({ title: `Client transferred to ${transferDept}` });
    setShowTransferDialog(false);
    setTransferDept('');
    setTransferUserId('');
    setSelectedClient(null);
    setShowDetailView(false);
  };

  // Handle add note
  const handleAddNote = () => {
    if (!note.trim() || !selectedClient) return;
    
    const lead = getLead(selectedClient);
    if (lead) {
      const newActivity: Activity = {
        id: Date.now().toString(),
        type: 'note',
        content: note,
        timestamp: new Date(),
        user: currentUser?.name || 'Unknown User',
        userId: currentUser?.id,
      };
      updateLead(lead.id, { 
        activities: [...lead.activities, newActivity],
        lastActivity: new Date(),
      });
    }
    
    updateClient(selectedClient.id, { lastActivity: new Date() });
    setNote('');
    toast({ title: 'Note added successfully' });
  };

  // Voice recording with speech-to-text
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        toast({ title: 'Recording saved', description: 'Voice note recorded and transcribed.' });
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast({ title: 'Recording started', description: 'Speak now...' });

      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          if (event.results[event.results.length - 1].isFinal) {
            setNote(prev => prev + ' ' + transcript);
          }
        };

        recognition.start();
        (mediaRecorderRef.current as any).recognition = recognition;
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Could not access microphone', variant: 'destructive' });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      if ((mediaRecorderRef.current as any).recognition) {
        (mediaRecorderRef.current as any).recognition.stop();
      }
      setIsRecording(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && selectedClient) {
      const lead = getLead(selectedClient);
      if (lead) {
        const newDocs = Array.from(files).map(file => ({
          id: Date.now().toString() + Math.random(),
          name: file.name,
          url: URL.createObjectURL(file),
          uploadedAt: new Date(),
        }));
        updateLead(lead.id, {
          documents: [...lead.documents, ...newDocs],
        });
      }
      updateClient(selectedClient.id, { lastActivity: new Date() });
      toast({ title: 'Documents uploaded', description: `${files.length} file(s) uploaded` });
    }
  };

  const handleCall = (phone: string) => window.open(`tel:${phone}`);
  const handleEmail = (email: string) => window.open(`mailto:${email}`);
  const handleWhatsApp = (phone: string) => {
    const phoneNumber = phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phoneNumber}`, '_blank');
  };

  const printReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Finance Management</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          {/* Monthly Money In - Clickable with Dropdown */}
          <div className="space-y-2">
            <div 
              className="dashboard-card gradient-primary text-primary-foreground cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => setShowMoneyInBreakdown(!showMoneyInBreakdown)}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg mb-2">Monthly Money In</h3>
                {showMoneyInBreakdown ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </div>
              <div className="text-3xl font-bold">₦{totalMonthlyIncome.toLocaleString()}</div>
              <div className="text-sm opacity-80">{monthlyInflows.length} transactions this month</div>
            </div>
            
            {/* Daily Breakdown for Money In */}
            {showMoneyInBreakdown && (
              <div className="bg-muted rounded-lg p-4 max-h-64 overflow-y-auto space-y-3">
                {dailyInflows.length > 0 ? dailyInflows.map(([date, data]) => (
                  <div key={date} className="border-b border-border pb-2 last:border-0">
                    <div className="flex justify-between items-center font-medium">
                      <span className="text-sm">{date}</span>
                      <span className="text-success">₦{data.total.toLocaleString()}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {data.items.map(item => (
                        <div key={item.id} className="flex justify-between text-xs text-muted-foreground pl-2">
                          <span>{item.name} - {item.paymentMode}</span>
                          <span>₦{item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-2">No inflows recorded this month</p>
                )}
              </div>
            )}
          </div>
          
          {/* Monthly Money Out - Clickable with Dropdown */}
          <div className="space-y-2">
            <div 
              className="dashboard-card bg-destructive/10 cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => setShowMoneyOutBreakdown(!showMoneyOutBreakdown)}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg mb-2 text-destructive">Monthly Money Out</h3>
                {showMoneyOutBreakdown ? <ChevronUp className="w-5 h-5 text-destructive" /> : <ChevronDown className="w-5 h-5 text-destructive" />}
              </div>
              <div className="text-3xl font-bold text-destructive">₦{totalMonthlyExpense.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">{monthlyOutflows.length} transactions this month</div>
            </div>
            
            {/* Daily Breakdown for Money Out */}
            {showMoneyOutBreakdown && (
              <div className="bg-muted rounded-lg p-4 max-h-64 overflow-y-auto space-y-3">
                {dailyOutflows.length > 0 ? dailyOutflows.map(([date, data]) => (
                  <div key={date} className="border-b border-border pb-2 last:border-0">
                    <div className="flex justify-between items-center font-medium">
                      <span className="text-sm">{date}</span>
                      <span className="text-destructive">₦{data.total.toLocaleString()}</span>
                    </div>
                    <div className="space-y-1 mt-1">
                      {data.items.map(item => (
                        <div key={item.id} className="flex justify-between text-xs text-muted-foreground pl-2">
                          <span>{item.name} - {item.paymentMode}</span>
                          <span>₦{item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground text-center py-2">No outflows recorded this month</p>
                )}
              </div>
            )}
          </div>
        </div>

        {!showDetailView ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border-r border-border pr-6">
              <h3 className="font-semibold text-primary mb-4">Client Accounts ({financeClients.length} in Finance)</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {financeClients.map((client) => {
                  const clearances = client.financeClearances || [];
                  const currentTransfer = client.financeTransferCount || 1;
                  const isCurrentTransferCleared = clearances.some(c => c.transferNumber === currentTransfer);
                  
                  return (
                    <div
                      key={client.id}
                      className={`p-4 rounded-lg cursor-pointer transition-all ${
                        selectedClient?.id === client.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/80'
                      }`}
                      onClick={() => setSelectedClient(client)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-medium">{client.name}</div>
                          <div className="text-sm opacity-80">{client.invoiceNo}</div>
                          <div className="text-sm">Balance: ₦{client.balance.toLocaleString()}</div>
                          
                          {/* Finance Clearance Ticks */}
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            {Array.from({ length: currentTransfer }).map((_, idx) => {
                              const transferNum = idx + 1;
                              const isCleared = clearances.some(c => c.transferNumber === transferNum);
                              return (
                                <div 
                                  key={transferNum}
                                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs ${
                                    isCleared 
                                      ? 'bg-success/20 text-success' 
                                      : 'bg-muted-foreground/20 text-muted-foreground'
                                  }`}
                                  title={isCleared ? `Transfer #${transferNum} cleared` : `Transfer #${transferNum} pending`}
                                >
                                  <CheckCircle className={`w-3 h-3 ${isCleared ? 'text-success' : 'text-muted-foreground'}`} />
                                  <span>#{transferNum}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {/* Prominent Quick Clear Checkbox Button */}
                          {!isCurrentTransferCleared ? (
                            <Button 
                              size="sm" 
                              className="bg-success hover:bg-success/90 text-success-foreground font-bold shadow-md"
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                setSelectedClient(client);
                                const transferNumber = client.financeTransferCount || 1;
                                addFinanceClearance(client.id, transferNumber, `Payment verified for transfer #${transferNumber}`);
                                toast({ title: 'Client cleared!', description: `Finance clearance #${transferNumber} recorded.` });
                              }}
                              title="Click to mark as cleared/verified"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Clear
                            </Button>
                          ) : (
                            <span className="flex items-center gap-1 text-success text-sm font-semibold bg-success/20 px-3 py-1.5 rounded-md border border-success/30">
                              <CheckCircle className="w-4 h-4" />
                              Cleared
                            </span>
                          )}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="bg-warning/10 border-warning text-warning hover:bg-warning hover:text-warning-foreground"
                            onClick={(e) => { e.stopPropagation(); setSelectedClient(client); setShowTransferDialog(true); }}
                          >
                            <Send className="w-4 h-4 mr-1" />
                            Transfer
                          </Button>
                          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setSelectedClient(client); setShowDetailView(true); }}>
                            <Eye className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {financeClients.length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No clients in Finance queue</p>
                )}
              </div>
              <Button className="w-full mt-4" variant="outline" onClick={() => setShowOtherIncomeModal(true)}>
                + Record Other Income
              </Button>
            </div>

            <div>
              {selectedClient ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-primary">{selectedClient.name}</h3>
                    {selectedClient.financeCleared && (
                      <span className="flex items-center gap-1 text-success text-sm">
                        <CheckCircle className="w-4 h-4" />
                        Verified/Cleared
                      </span>
                    )}
                  </div>

                  {selectedClient.transferredFrom && (
                    <div className="bg-info/10 border border-info rounded-lg p-3">
                      <p className="text-sm text-info"><strong>Transferred from:</strong> {selectedClient.transferredFrom}</p>
                    </div>
                  )}
                  
                  <div className="gradient-primary text-primary-foreground rounded-lg p-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm opacity-80">Package Amount</div>
                        <div className="text-xl font-bold">₦{selectedClient.packageAmount.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-sm opacity-80">Amount Paid</div>
                        <div className="text-xl font-bold">₦{selectedClient.amountPaid.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-sm opacity-80">Balance</div>
                        <div className="text-xl font-bold">₦{selectedClient.balance.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-sm opacity-80">Invoice No.</div>
                        <div className="text-lg font-bold">{selectedClient.invoiceNo}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => setShowPaymentModal(true)}>Record Payment</Button>
                    <Button variant="destructive" onClick={() => setShowRefundModal(true)}>Record Refund</Button>
                    <Button className="bg-warning hover:bg-warning/90" onClick={() => setShowExcessModal(true)}>Record Excess</Button>
                    <Button className="bg-success hover:bg-success/90" onClick={() => setShowInvoice(true)}>
                      Generate Invoice
                    </Button>
                    <Button className="bg-info hover:bg-info/90" onClick={handleEmailInvoice}>Email Invoice</Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!selectedClient.financeCleared && (
                      <Button onClick={handleFinanceClearance} className="bg-success hover:bg-success/90">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Mark as Cleared/Verified
                      </Button>
                    )}
                    <Button onClick={() => setShowTransferDialog(true)} className="bg-warning hover:bg-warning/90">
                      <Send className="w-4 h-4 mr-2" />
                      Transfer
                    </Button>
                    <Button variant="outline" onClick={() => setShowDetailView(true)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Full Details
                    </Button>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-3">Payment History</h4>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedClient.payments.map((payment) => (
                        <div key={payment.id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                          <div>
                            <div className={`font-medium ${payment.amount < 0 ? 'text-destructive' : ''}`}>
                              {payment.amount < 0 ? '-' : ''}₦{Math.abs(payment.amount).toLocaleString()}
                            </div>
                            <div className="text-sm text-muted-foreground">{payment.method}</div>
                            {payment.description && (
                              <div className="text-xs text-muted-foreground">{payment.description}</div>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(payment.date).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                      {selectedClient.payments.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No payments recorded</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  Select a client to view details
                </div>
              )}
            </div>
          </div>
        ) : selectedClient && (
          <div className="border border-border rounded-lg p-5">
            <Button variant="outline" onClick={() => setShowDetailView(false)} className="mb-4">
              ← Back to Client List
            </Button>

            <h3 className="text-xl font-bold text-primary mb-4">{selectedClient.name}</h3>

            {/* Finance Clearance Badge */}
            {selectedClient.financeCleared && (
              <div className="bg-success/10 border border-success rounded-lg p-3 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-success" />
                <span className="text-success font-medium">Finance Verified/Cleared</span>
                <span className="text-sm text-muted-foreground">by {selectedClient.financeClearedBy}</span>
              </div>
            )}

            {/* Transfer Source */}
            {selectedClient.transferredFrom && (
              <div className="bg-info/10 border border-info rounded-lg p-3 mb-4">
                <p className="text-sm text-info"><strong>Transferred from:</strong> {selectedClient.transferredFrom}</p>
              </div>
            )}

            {/* Collapsible Summary */}
            <Collapsible open={true} className="mb-4">
              <CollapsibleTrigger asChild>
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    <h4 className="font-semibold text-primary">Client Summary</h4>
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2">
                <div className="bg-muted rounded-lg p-4 space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div><span className="text-sm text-muted-foreground">Name:</span><p className="font-medium">{selectedClient.name}</p></div>
                    <div><span className="text-sm text-muted-foreground">Package:</span><p className="font-medium">{selectedClient.package}</p></div>
                    <div><span className="text-sm text-muted-foreground">Invoice:</span><p className="font-medium">{selectedClient.invoiceNo}</p></div>
                    <div><span className="text-sm text-muted-foreground">Days on Queue:</span><p className="font-medium">{getDaysOnQueue(selectedClient.assignedAt)}</p></div>
                    <div><span className="text-sm text-muted-foreground">Amount Paid:</span><p className="font-medium text-success">₦{selectedClient.amountPaid.toLocaleString()}</p></div>
                    <div><span className="text-sm text-muted-foreground">Balance:</span><p className="font-medium text-destructive">₦{selectedClient.balance.toLocaleString()}</p></div>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">Discussion Summary:</span>
                    <p className="text-sm mt-1">{getClientSummary(selectedClient)}</p>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Activity Log */}
            <Collapsible open={isActivityLogOpen} onOpenChange={setIsActivityLogOpen} className="mb-4">
              <CollapsibleTrigger asChild>
                <div className="bg-muted border border-border rounded-lg p-4 cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold text-primary">Activity Log ({getLead(selectedClient)?.activities.length || 0})</h4>
                    </div>
                    {isActivityLogOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2">
                <div className="bg-card border border-border rounded-lg p-4 max-h-64 overflow-y-auto">
                  {(getLead(selectedClient)?.activities || []).length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No activities recorded yet</p>
                  ) : (
                    <div className="space-y-3">
                      {(getLead(selectedClient)?.activities || []).map((activity) => (
                        <div key={activity.id} className="border-b border-border pb-3 last:border-0">
                          <div className="flex justify-between items-start">
                            <span className="font-medium capitalize text-sm bg-primary/10 text-primary px-2 py-0.5 rounded">
                              {activity.type.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-muted-foreground">{new Date(activity.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-sm mt-2">{activity.content}</p>
                          <p className="text-xs text-muted-foreground mt-1">By: {activity.user}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Document Management */}
            <div className="bg-muted rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-primary mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Document Management
              </h4>
              <input ref={fileInputRef} type="file" className="hidden" multiple onChange={handleFileUpload} />
              <Button onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" />
                Upload Documents
              </Button>
              <div className="mt-3">
                {(getLead(selectedClient)?.documents || []).length > 0 ? (
                  <div className="space-y-2">
                    {(getLead(selectedClient)?.documents || []).map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-card p-2 rounded border border-border">
                        <span className="text-sm">{doc.name}</span>
                        <span className="text-xs text-muted-foreground">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
                )}
              </div>
            </div>

            {/* Recording Indicator */}
            {isRecording && (
              <div className="bg-muted rounded-lg p-5 mb-4 text-center border-2 border-destructive">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
                  <span className="font-semibold text-destructive">Recording in progress...</span>
                </div>
                <Button onClick={stopRecording} variant="destructive">
                  <Square className="w-4 h-4 mr-2" />
                  Stop Recording
                </Button>
              </div>
            )}

            {/* Notes Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-primary">Add Activity Note</h4>
              <Textarea placeholder="Enter activity note..." value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleAddNote}>Add Note</Button>
                <Button 
                  onClick={isRecording ? stopRecording : startRecording} 
                  className={isRecording ? "bg-destructive" : "bg-purple-600 hover:bg-purple-700"}
                >
                  {isRecording ? <Square className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                  {isRecording ? 'Stop' : 'Voice Note'}
                </Button>
                <Button onClick={() => handleCall(selectedClient.phone)} className="bg-success hover:bg-success/90">
                  <Phone className="w-4 h-4 mr-2" />
                  Call
                </Button>
                <Button onClick={() => handleEmail(selectedClient.email)} className="bg-info hover:bg-info/90">
                  <Mail className="w-4 h-4 mr-2" />
                  Email
                </Button>
                <Button onClick={() => handleWhatsApp(selectedClient.phone)} className="bg-green-500 hover:bg-green-600">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </Button>
                {!selectedClient.financeCleared && (
                  <Button onClick={handleFinanceClearance} className="bg-success hover:bg-success/90">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Cleared/Verified
                  </Button>
                )}
                <Button onClick={() => setShowTransferDialog(true)} className="bg-warning hover:bg-warning/90">
                  <Send className="w-4 h-4 mr-2" />
                  Transfer
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment - {selectedClient?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input 
                type="number" 
                placeholder="Enter amount" 
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                  <SelectItem value="POS">POS</SelectItem>
                  <SelectItem value="Cheque/Draft">Cheque/Draft</SelectItem>
                  <SelectItem value="Multiple Methods">Multiple Methods</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input 
                type="date" 
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input 
                placeholder="Payment description" 
                value={paymentDescription}
                onChange={(e) => setPaymentDescription(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" className="flex-1">Record Payment</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowPaymentModal(false); resetForms(); }}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Receipt Modal */}
      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-md print:max-w-full">
          <DialogHeader>
            <DialogTitle>Payment Receipt</DialogTitle>
          </DialogHeader>
          {selectedClient && lastPayment && (
            <div className="border border-border rounded-lg p-6" id="receipt">
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-primary">Fly Connect Global</h3>
                <p className="text-sm text-muted-foreground">
                  10, Thomas Olaniyan Street, Idi-iroko, Anthony Village, Lagos
                </p>
                <p className="text-sm text-muted-foreground">📞 07003339333</p>
              </div>
              <div className="border-t-2 border-primary pt-4 space-y-3">
                <div className="text-center mb-4">
                  <span className="text-lg font-bold">PAYMENT RECEIPT</span>
                </div>
                <div className="flex justify-between">
                  <span>Receipt No:</span>
                  <span className="font-bold">RCP-{lastPayment.id.slice(-6)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date:</span>
                  <span>{new Date(lastPayment.date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span>{selectedClient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Invoice No:</span>
                  <span>{selectedClient.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Method:</span>
                  <span>{lastPayment.method}</span>
                </div>
                <div className="flex justify-between">
                  <span>Description:</span>
                  <span>{lastPayment.description}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-3">
                  <span>Amount Paid:</span>
                  <span className="text-success">₦{lastPayment.amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Balance:</span>
                  <span className="text-destructive">₦{selectedClient.balance.toLocaleString()}</span>
                </div>
              </div>
              <div className="mt-6 text-center text-sm text-muted-foreground">
                <p>Thank you for your payment!</p>
                <p>Received by: {currentUser?.name}</p>
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-4">
            <Button onClick={printReceipt} className="flex-1">
              <Printer className="w-4 h-4 mr-2" />
              Print Receipt
            </Button>
            <Button variant="outline" onClick={() => setShowReceipt(false)} className="flex-1">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Record Refund Modal */}
      <Dialog open={showRefundModal} onOpenChange={setShowRefundModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Refund - {selectedClient?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRecordRefund} className="space-y-4">
            <div className="space-y-2">
              <Label>Refund Amount *</Label>
              <Input 
                type="number" 
                placeholder="Enter refund amount" 
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Reason for Refund</Label>
              <Textarea 
                placeholder="Enter reason for refund" 
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" variant="destructive" className="flex-1">Record Refund</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowRefundModal(false); resetForms(); }}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Excess Modal */}
      <Dialog open={showExcessModal} onOpenChange={setShowExcessModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Excess Payment - {selectedClient?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRecordExcess} className="space-y-4">
            <div className="space-y-2">
              <Label>Excess Amount *</Label>
              <Input 
                type="number" 
                placeholder="Enter excess amount" 
                value={excessAmount}
                onChange={(e) => setExcessAmount(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input 
                placeholder="Enter description" 
                value={excessDescription}
                onChange={(e) => setExcessDescription(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" className="flex-1 bg-warning hover:bg-warning/90">Record Excess</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowExcessModal(false); resetForms(); }}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Other Income Modal */}
      <Dialog open={showOtherIncomeModal} onOpenChange={setShowOtherIncomeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Other Income</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRecordOtherIncome} className="space-y-4">
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input 
                type="number" 
                placeholder="Enter amount" 
                value={otherIncomeAmount}
                onChange={(e) => setOtherIncomeAmount(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Income Source *</Label>
              <Input 
                placeholder="e.g., Consultation fee, Service charge" 
                value={otherIncomeSource}
                onChange={(e) => setOtherIncomeSource(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea 
                placeholder="Additional details" 
                value={otherIncomeDescription}
                onChange={(e) => setOtherIncomeDescription(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" className="flex-1">Record Income</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowOtherIncomeModal(false); resetForms(); }}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invoice Preview Modal */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Preview</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="border border-border rounded-lg p-6">
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-primary">Fly Connect Global</h3>
                <p className="text-sm text-muted-foreground">
                  10, Thomas Olaniyan Street, Idi-iroko, Anthony Village, Lagos
                </p>
                <div className="flex justify-center gap-4 text-sm mt-2">
                  <span>🐦 @iflyconnect_102</span>
                  <span>📞 07003339333</span>
                </div>
              </div>
              <div className="border-t-2 border-primary pt-4 space-y-3">
                <div className="flex justify-between">
                  <span>Invoice No:</span>
                  <span className="font-bold">{selectedClient.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span>{selectedClient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Email:</span>
                  <span>{selectedClient.email}</span>
                </div>
                <div className="flex justify-between">
                  <span>Package:</span>
                  <span>{selectedClient.package}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Amount:</span>
                  <span>₦{selectedClient.packageAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount Paid:</span>
                  <span className="text-success">₦{selectedClient.amountPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-3">
                  <span>Balance:</span>
                  <span className="text-destructive">₦{selectedClient.balance.toLocaleString()}</span>
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Button onClick={handleEmailInvoice} className="flex-1 bg-info hover:bg-info/90">
                  Email Invoice
                </Button>
                <Button onClick={() => window.print()} variant="outline" className="flex-1">
                  Print Invoice
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Transfer Dialog */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="mb-2 block">Select Department</Label>
              <Select value={transferDept} onValueChange={(v) => { setTransferDept(v as Department); setTransferUserId(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admission">Admission</SelectItem>
                  <SelectItem value="Visa">Visa</SelectItem>
                  <SelectItem value="Business Development Office">Business Development Office</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {transferDept && departmentUsers.length > 0 && (
              <div>
                <Label className="mb-2 block">Select User (Optional)</Label>
                <Select value={transferUserId} onValueChange={setTransferUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentUsers.map(user => (
                      <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowTransferDialog(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleTransfer} className="flex-1">Transfer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FinanceModule;
