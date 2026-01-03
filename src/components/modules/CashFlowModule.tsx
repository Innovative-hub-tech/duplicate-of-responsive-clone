import React, { useState, useRef, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowUpCircle, ArrowDownCircle, DollarSign, Printer, Search, Mail, Eye, User, FileDown, History, Receipt } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CashFlow } from '@/types/crm';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

const CashFlowModule: React.FC = () => {
  const { cashFlows, addCashFlow, currentUser, clients, updateClient } = useApp();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [showViewReceiptDialog, setShowViewReceiptDialog] = useState(false);
  const [showPaymentHistoryDialog, setShowPaymentHistoryDialog] = useState(false);
  const [showTransactionPane, setShowTransactionPane] = useState(false);
  const [selectedHistoryClient, setSelectedHistoryClient] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<CashFlow | null>(null);
  const [flowType, setFlowType] = useState<'inflow' | 'outflow'>('inflow');
  const [searchTerm, setSearchTerm] = useState('');
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [transactionClientSearchOpen, setTransactionClientSearchOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientBalance, setClientBalance] = useState<string>('');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    amount: '',
    paymentMode: '' as 'Cash' | 'Cheques' | 'Bank Transfer' | 'POS' | 'Others' | '',
  });
  const [transactionData, setTransactionData] = useState({
    name: '',
    balance: '',
    amountPaid: '',
    description: '',
    flowType: 'inflow' as 'inflow' | 'outflow',
    paymentMode: '' as 'Cash' | 'Cheques' | 'Bank Transfer' | 'POS' | 'Others' | '',
    clientId: null as string | null,
  });
  const receiptRef = useRef<HTMLDivElement>(null);

  // Generate unique receipt number
  const generateReceiptNo = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `FCG-${year}${month}-${random}`;
  };

  // Get selected client details
  const selectedClient = useMemo(() => {
    if (!selectedClientId) return null;
    return clients.find(c => c.id === selectedClientId);
  }, [selectedClientId, clients]);

  // Calculate client's total payments from cash flows
  const getClientPayments = (clientId: string) => {
    return cashFlows
      .filter(cf => cf.clientId === clientId && cf.type === 'inflow')
      .reduce((sum, cf) => sum + cf.amount, 0);
  };

  // Get client payment history
  const getClientPaymentHistory = (clientId: string) => {
    return cashFlows
      .filter(cf => cf.clientId === clientId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Get clients with payment history
  const clientsWithPayments = useMemo(() => {
    const clientIds = new Set(cashFlows.filter(cf => cf.clientId).map(cf => cf.clientId));
    return clients.filter(c => clientIds.has(c.id));
  }, [clients, cashFlows]);

  const handleClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setSelectedClientId(clientId);
      setFormData(prev => ({ ...prev, name: client.name }));
      // Pre-fill balance from package amount if available
      if (client.packageAmount) {
        const paid = getClientPayments(clientId);
        setClientBalance((client.packageAmount - paid).toString());
      }
    }
    setClientSearchOpen(false);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.amount || !formData.paymentMode) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    const receiptNo = generateReceiptNo();
    const amount = parseFloat(formData.amount);

    // Auto-match client by name if not already selected
    let matchedClientId = selectedClientId;
    let matchedClient = selectedClient;
    
    if (!matchedClientId) {
      // Try to find client by name (case-insensitive)
      const nameMatch = clients.find(c => 
        c.name.toLowerCase().trim() === formData.name.toLowerCase().trim()
      );
      if (nameMatch) {
        matchedClientId = nameMatch.id;
        matchedClient = nameMatch;
      }
    }

    // Calculate client balance if client is matched or manual balance provided
    let calculatedBalance: number | undefined;
    let amountPaid: number | undefined;
    
    if (matchedClient && flowType === 'inflow') {
      const previousPayments = getClientPayments(matchedClient.id);
      amountPaid = previousPayments + amount;
      // Use manual balance if provided, otherwise calculate from package
      if (clientBalance) {
        calculatedBalance = parseFloat(clientBalance) - amount;
      } else if (matchedClient.packageAmount) {
        calculatedBalance = matchedClient.packageAmount - amountPaid;
      }
      
      // Update the client's actual balance and amount paid
      updateClient(matchedClient.id, {
        balance: calculatedBalance !== undefined ? calculatedBalance : matchedClient.balance - amount,
        amountPaid: amountPaid,
      });
    } else if (clientBalance && flowType === 'inflow') {
      // Manual balance entry without client selection
      calculatedBalance = parseFloat(clientBalance) - amount;
      amountPaid = amount;
    }

    const newCashFlow: Omit<CashFlow, 'id' | 'date'> = {
      type: flowType,
      name: formData.name,
      description: formData.description,
      amount: amount,
      paymentMode: formData.paymentMode as 'Cash' | 'Cheques' | 'Bank Transfer' | 'POS' | 'Others',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo,
      clientId: matchedClientId || undefined,
      clientEmail: matchedClient?.email,
      clientBalance: calculatedBalance,
      amountPaid,
    };

    addCashFlow(newCashFlow);

    // Show receipt for both inflow and outflow
    const receiptRecord: CashFlow = {
      ...newCashFlow,
      id: Date.now().toString(),
      date: new Date(),
    };
    setReceiptData(receiptRecord);
    setShowReceiptDialog(true);

    toast({ title: 'Success', description: `Cash ${flowType} recorded successfully${matchedClient && !selectedClientId ? ` (matched to client ${matchedClient.name})` : ''}` });
    setShowDialog(false);
    setFormData({ name: '', description: '', amount: '', paymentMode: '' });
    setSelectedClientId(null);
    setClientBalance('');
  };

  const handlePrintReceipt = () => {
    const printContent = receiptRef.current;
    if (!printContent) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Payment Receipt - Fly Connect Global</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .receipt { max-width: 400px; margin: 0 auto; border: 2px solid #333; padding: 20px; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 15px; }
            .logo { font-size: 24px; font-weight: bold; color: #1a365d; }
            .details { margin: 15px 0; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #ccc; }
            .label { font-weight: bold; }
            .amount { font-size: 24px; text-align: center; color: #22c55e; font-weight: bold; margin: 20px 0; }
            .balance { font-size: 16px; text-align: center; color: #f59e0b; font-weight: bold; margin: 10px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleExportPDF = (receipt: CashFlow) => {
    // Create PDF-like content in new window
    const pdfWindow = window.open('', '_blank');
    if (!pdfWindow) return;
    
    const balanceSection = receipt.clientBalance !== undefined ? `
      <div style="text-align: center; margin: 20px 0; padding: 15px; background: #fef3c7; border-radius: 8px; border: 1px solid #f59e0b;">
        <div style="font-size: 12px; color: #666;">Total Paid</div>
        <div style="font-size: 18px; font-weight: bold; color: #22c55e;">₦${receipt.amountPaid?.toLocaleString()}</div>
        <div style="font-size: 12px; color: #666; margin-top: 10px;">Balance Remaining</div>
        <div style="font-size: 20px; font-weight: bold; color: #f59e0b;">₦${receipt.clientBalance?.toLocaleString()}</div>
      </div>
    ` : '';

    pdfWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${receipt.type === 'inflow' ? 'Receipt' : 'Voucher'} - ${receipt.receiptNo}</title>
          <style>
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; background: #f5f5f5; margin: 0; }
            .receipt-container { max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #1a365d 0%, #2d4a7c 100%); color: white; padding: 30px; text-align: center; }
            .logo { font-size: 28px; font-weight: bold; margin-bottom: 5px; }
            .tagline { font-size: 12px; opacity: 0.9; }
            .receipt-type { background: ${receipt.type === 'inflow' ? '#22c55e' : '#ef4444'}; color: white; padding: 10px 20px; text-align: center; font-weight: bold; font-size: 16px; }
            .content { padding: 30px; }
            .receipt-no { text-align: center; margin-bottom: 20px; }
            .receipt-no span { background: #f3f4f6; padding: 8px 16px; border-radius: 20px; font-family: monospace; font-size: 14px; }
            .date { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }
            .details { border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 20px 0; margin: 20px 0; }
            .row { display: flex; justify-content: space-between; padding: 10px 0; }
            .label { color: #666; font-weight: 500; }
            .value { font-weight: 600; color: #333; }
            .amount-section { text-align: center; padding: 20px; background: #f9fafb; border-radius: 8px; margin: 20px 0; }
            .amount-label { font-size: 12px; color: #666; margin-bottom: 5px; }
            .amount { font-size: 36px; font-weight: bold; color: ${receipt.type === 'inflow' ? '#22c55e' : '#ef4444'}; }
            .footer { text-align: center; padding: 20px; border-top: 1px solid #e5e7eb; color: #666; font-size: 12px; }
            .processed-by { font-weight: 600; color: #333; margin-bottom: 10px; }
            .download-btn { display: block; width: calc(100% - 60px); margin: 20px 30px 30px; padding: 15px; background: #1a365d; color: white; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; }
            .download-btn:hover { background: #2d4a7c; }
            @media print { .download-btn { display: none; } }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="header">
              <div class="logo">FLY CONNECT GLOBAL</div>
              <div class="tagline">Immigration & Education Consultants</div>
            </div>
            <div class="receipt-type">${receipt.type === 'inflow' ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER'}</div>
            <div class="content">
              <div class="receipt-no"><span>${receipt.receiptNo}</span></div>
              <div class="date">Date: ${new Date(receipt.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              <div class="details">
                <div class="row">
                  <span class="label">${receipt.type === 'inflow' ? 'Received From' : 'Paid To'}:</span>
                  <span class="value">${receipt.name}</span>
                </div>
                <div class="row">
                  <span class="label">Description:</span>
                  <span class="value">${receipt.description || 'N/A'}</span>
                </div>
                <div class="row">
                  <span class="label">Payment Mode:</span>
                  <span class="value">${receipt.paymentMode}</span>
                </div>
              </div>
              <div class="amount-section">
                <div class="amount-label">${receipt.type === 'inflow' ? 'Amount Received' : 'Amount Paid'}</div>
                <div class="amount">₦${receipt.amount.toLocaleString()}</div>
              </div>
              ${balanceSection}
            </div>
            <div class="footer">
              <div class="processed-by">${receipt.type === 'inflow' ? 'Received By' : 'Processed By'}: ${receipt.recordedBy}</div>
              <div>${receipt.type === 'inflow' ? 'Thank you for your payment!' : 'Payment processed successfully'}</div>
            </div>
          </div>
          <button class="download-btn" onclick="window.print()">Download as PDF</button>
        </body>
      </html>
    `);
    pdfWindow.document.close();
    toast({ title: 'PDF Export', description: 'Use "Save as PDF" in print dialog to save' });
  };

  const handleEmailReceipt = (receipt: CashFlow) => {
    if (!receipt.clientEmail) {
      toast({ title: 'Error', description: 'No client email available', variant: 'destructive' });
      return;
    }
    
    const subject = encodeURIComponent(`Payment Receipt - ${receipt.receiptNo}`);
    const body = encodeURIComponent(
      `Dear ${receipt.name},\n\n` +
      `Please find below your payment receipt details:\n\n` +
      `Receipt No: ${receipt.receiptNo}\n` +
      `Date: ${new Date(receipt.date).toLocaleDateString()}\n` +
      `Amount: ₦${receipt.amount.toLocaleString()}\n` +
      `Payment Mode: ${receipt.paymentMode}\n` +
      (receipt.amountPaid !== undefined ? `Total Paid: ₦${receipt.amountPaid.toLocaleString()}\n` : '') +
      (receipt.clientBalance !== undefined ? `Balance Remaining: ₦${receipt.clientBalance.toLocaleString()}\n` : '') +
      `\nThank you for your payment!\n\n` +
      `Best Regards,\nFly Connect Global`
    );
    
    window.open(`mailto:${receipt.clientEmail}?subject=${subject}&body=${body}`);
    toast({ title: 'Success', description: 'Email client opened with receipt details' });
  };

  const openDialog = (type: 'inflow' | 'outflow') => {
    setFlowType(type);
    setSelectedClientId(null);
    setClientBalance('');
    setFormData({ name: '', description: '', amount: '', paymentMode: '' });
    setShowDialog(true);
  };

  const openTransactionPane = () => {
    setTransactionData({
      name: '',
      balance: '',
      amountPaid: '',
      description: '',
      flowType: 'inflow',
      paymentMode: '',
      clientId: null,
    });
    setTransactionClientSearchOpen(false);
    setShowTransactionPane(true);
  };

  const handleTransactionClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setTransactionData(prev => ({
        ...prev,
        name: client.name,
        clientId: clientId,
        balance: client.balance?.toString() || '',
      }));
    }
    setTransactionClientSearchOpen(false);
  };

  const handleTransactionSubmit = () => {
    if (!transactionData.name || !transactionData.amountPaid) {
      toast({ title: 'Error', description: 'Please fill Name and Amount Paid', variant: 'destructive' });
      return;
    }

    // For inflow, payment mode is required
    if (transactionData.flowType === 'inflow' && !transactionData.paymentMode) {
      toast({ title: 'Error', description: 'Please select a payment mode for cash inflow', variant: 'destructive' });
      return;
    }

    const receiptNo = generateReceiptNo();
    const amount = parseFloat(transactionData.amountPaid);
    const balanceValue = transactionData.balance ? parseFloat(transactionData.balance) : undefined;

    // Auto-match client by name if not already selected
    let matchedClientId = transactionData.clientId;
    let matchedClient = matchedClientId ? clients.find(c => c.id === matchedClientId) : null;
    
    if (!matchedClientId) {
      // Try to find client by name (case-insensitive)
      const nameMatch = clients.find(c => 
        c.name.toLowerCase().trim() === transactionData.name.toLowerCase().trim()
      );
      if (nameMatch) {
        matchedClientId = nameMatch.id;
        matchedClient = nameMatch;
      }
    }

    // Create cash flow record
    const newCashFlow: Omit<CashFlow, 'id' | 'date'> = {
      type: transactionData.flowType,
      name: transactionData.name,
      description: transactionData.description,
      amount: amount,
      paymentMode: transactionData.paymentMode || 'Cash',
      recordedBy: currentUser?.name || 'Unknown',
      receiptNo,
      clientId: matchedClientId || undefined,
      clientEmail: matchedClientId ? clients.find(c => c.id === matchedClientId)?.email : undefined,
      clientBalance: balanceValue !== undefined ? (transactionData.flowType === 'inflow' ? balanceValue - amount : balanceValue + amount) : undefined,
      amountPaid: amount,
    };

    addCashFlow(newCashFlow);

    // Update client balance if client is matched (either selected or auto-matched) and balance was entered
    if (matchedClientId && matchedClient) {
      if (balanceValue !== undefined) {
        const newBalance = transactionData.flowType === 'inflow' 
          ? balanceValue - amount 
          : balanceValue + amount;
        
        updateClient(matchedClientId, {
          balance: newBalance,
          amountPaid: transactionData.flowType === 'inflow' 
            ? (matchedClient.amountPaid || 0) + amount 
            : matchedClient.amountPaid,
        });
      } else {
        // Even without balance, update amountPaid for inflows
        if (transactionData.flowType === 'inflow') {
          updateClient(matchedClientId, {
            amountPaid: (matchedClient.amountPaid || 0) + amount,
            balance: matchedClient.balance - amount,
          });
        }
      }
    }

    // Show receipt
    const receiptRecord: CashFlow = {
      ...newCashFlow,
      id: Date.now().toString(),
      date: new Date(),
    };
    setReceiptData(receiptRecord);
    setShowReceiptDialog(true);

    toast({ title: 'Success', description: `Transaction recorded successfully${matchedClient && !transactionData.clientId ? ` (matched to client ${matchedClient.name})` : ''}` });
    setShowTransactionPane(false);
  };

  const viewReceipt = (flow: CashFlow) => {
    setReceiptData(flow);
    setShowViewReceiptDialog(true);
  };

  const openPaymentHistory = (clientId: string) => {
    setSelectedHistoryClient(clientId);
    setShowPaymentHistoryDialog(true);
  };

  const totalInflow = cashFlows.filter(f => f.type === 'inflow').reduce((sum, f) => sum + f.amount, 0);
  const totalOutflow = cashFlows.filter(f => f.type === 'outflow').reduce((sum, f) => sum + f.amount, 0);
  const netFlow = totalInflow - totalOutflow;

  // Filter transactions by search term (receipt no or name)
  const filteredCashFlows = useMemo(() => {
    if (!searchTerm) return cashFlows;
    const term = searchTerm.toLowerCase();
    return cashFlows.filter(f => 
      f.receiptNo?.toLowerCase().includes(term) || 
      f.name.toLowerCase().includes(term)
    );
  }, [cashFlows, searchTerm]);

  // Get selected client's payment history
  const selectedClientHistory = useMemo(() => {
    if (!selectedHistoryClient) return [];
    return getClientPaymentHistory(selectedHistoryClient);
  }, [selectedHistoryClient, cashFlows]);

  const historyClient = useMemo(() => {
    if (!selectedHistoryClient) return null;
    return clients.find(c => c.id === selectedHistoryClient);
  }, [selectedHistoryClient, clients]);

  // If transaction pane is open, show the transaction form
  if (showTransactionPane) {
    return (
      <div className="module-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-primary">Record Transaction</h2>
          <Button variant="outline" onClick={() => setShowTransactionPane(false)}>
            Back to Cash Flow
          </Button>
        </div>
        
        <form onSubmit={(e) => { e.preventDefault(); handleTransactionSubmit(); }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Client Search */}
            <div className="space-y-2">
              <Label>Search Client (Optional)</Label>
              <Popover open={transactionClientSearchOpen} onOpenChange={setTransactionClientSearchOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start">
                    <User className="w-4 h-4 mr-2" />
                    {transactionData.clientId 
                      ? clients.find(c => c.id === transactionData.clientId)?.name 
                      : 'Search and select a client...'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search clients..." />
                    <CommandList>
                      <CommandEmpty>No clients found.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem onSelect={() => { 
                          setTransactionData(prev => ({ ...prev, clientId: null, name: '', balance: '' })); 
                          setTransactionClientSearchOpen(false); 
                        }}>
                          <span className="text-muted-foreground">-- Clear selection --</span>
                        </CommandItem>
                        {clients.map(client => (
                          <CommandItem key={client.id} onSelect={() => handleTransactionClientSelect(client.id)}>
                            <div className="flex flex-col">
                              <span>{client.name}</span>
                              <span className="text-xs text-muted-foreground">
                                Balance: ₦{client.balance?.toLocaleString() || '0'}
                              </span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                placeholder="Enter name manually or select from clients"
                value={transactionData.name}
                onChange={(e) => setTransactionData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Balance */}
            <div className="space-y-2">
              <Label>Balance</Label>
              <Input
                type="number"
                placeholder="Enter current balance (optional)"
                value={transactionData.balance}
                onChange={(e) => setTransactionData(prev => ({ ...prev, balance: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                This balance will be saved to the client's profile when submitted
              </p>
            </div>
            
            {/* Amount Paid */}
            <div className="space-y-2">
              <Label>Amount Paid *</Label>
              <Input
                type="number"
                placeholder="Enter amount paid"
                value={transactionData.amountPaid}
                onChange={(e) => setTransactionData(prev => ({ ...prev, amountPaid: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Description */}
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Enter description"
                value={transactionData.description}
                onChange={(e) => setTransactionData(prev => ({ ...prev, description: e.target.value }))}
                className="min-h-[80px] resize-none"
              />
            </div>

            {/* Transaction Type & Payment Mode */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Transaction Type *</Label>
                <RadioGroup
                  value={transactionData.flowType}
                  onValueChange={(v) => setTransactionData(prev => ({ ...prev, flowType: v as 'inflow' | 'outflow' }))}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="inflow" id="trans-cash-in" />
                    <Label htmlFor="trans-cash-in" className="cursor-pointer flex items-center gap-1">
                      <ArrowUpCircle className="w-4 h-4 text-success" />
                      Cash In
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="outflow" id="trans-cash-out" />
                    <Label htmlFor="trans-cash-out" className="cursor-pointer flex items-center gap-1">
                      <ArrowDownCircle className="w-4 h-4 text-destructive" />
                      Cash Out
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>
                  Mode of Payment {transactionData.flowType === 'inflow' ? '*' : '(Optional)'}
                </Label>
                <Select
                  value={transactionData.paymentMode}
                  onValueChange={(v) => setTransactionData(prev => ({ ...prev, paymentMode: v as any }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Cheques">Cheques</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="POS">POS</SelectItem>
                    <SelectItem value="Others">Others</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Preview of new balance */}
          {transactionData.balance && transactionData.amountPaid && (
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-medium mb-2">Balance Preview</h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Current Balance:</span>
                  <p className="font-medium">₦{parseFloat(transactionData.balance).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Amount {transactionData.flowType === 'inflow' ? 'Received' : 'Paid'}:</span>
                  <p className={`font-medium ${transactionData.flowType === 'inflow' ? 'text-success' : 'text-destructive'}`}>
                    {transactionData.flowType === 'inflow' ? '-' : '+'}₦{parseFloat(transactionData.amountPaid).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">New Balance:</span>
                  <p className="font-medium text-warning">
                    ₦{(transactionData.flowType === 'inflow' 
                      ? parseFloat(transactionData.balance) - parseFloat(transactionData.amountPaid)
                      : parseFloat(transactionData.balance) + parseFloat(transactionData.amountPaid)
                    ).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <Button type="submit" className="w-full">
            Record Transaction
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="module-card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <h2 className="text-2xl font-bold text-primary">Cash Flow Management</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openTransactionPane} className="bg-primary hover:bg-primary/90">
            <Receipt className="w-4 h-4 mr-2" />
            Transaction
          </Button>
          <Button onClick={() => openDialog('inflow')} className="bg-success hover:bg-success/90">
            <ArrowUpCircle className="w-4 h-4 mr-2" />
            Record Inflow
          </Button>
          <Button onClick={() => openDialog('outflow')} variant="destructive">
            <ArrowDownCircle className="w-4 h-4 mr-2" />
            Record Outflow
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="dashboard-card text-center bg-success/10 border border-success">
          <ArrowUpCircle className="w-8 h-8 text-success mx-auto mb-2" />
          <h3 className="text-sm text-muted-foreground">Total Inflow</h3>
          <p className="text-2xl font-bold text-success">₦{totalInflow.toLocaleString()}</p>
        </div>
        <div className="dashboard-card text-center bg-destructive/10 border border-destructive">
          <ArrowDownCircle className="w-8 h-8 text-destructive mx-auto mb-2" />
          <h3 className="text-sm text-muted-foreground">Total Outflow</h3>
          <p className="text-2xl font-bold text-destructive">₦{totalOutflow.toLocaleString()}</p>
        </div>
        <div className={`dashboard-card text-center ${netFlow >= 0 ? 'bg-success/10 border border-success' : 'bg-destructive/10 border border-destructive'}`}>
          <DollarSign className={`w-8 h-8 mx-auto mb-2 ${netFlow >= 0 ? 'text-success' : 'text-destructive'}`} />
          <h3 className="text-sm text-muted-foreground">Net Cash Flow</h3>
          <p className={`text-2xl font-bold ${netFlow >= 0 ? 'text-success' : 'text-destructive'}`}>
            ₦{netFlow.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Search Section */}
      <div className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input 
            placeholder="Search by receipt number or name..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All Transactions</TabsTrigger>
          <TabsTrigger value="inflow">Inflows</TabsTrigger>
          <TabsTrigger value="outflow">Outflows</TabsTrigger>
          <TabsTrigger value="clients">Client Payments</TabsTrigger>
        </TabsList>

        {['all', 'inflow', 'outflow'].map(tab => (
          <TabsContent key={tab} value={tab}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted">
                    <th className="p-3 text-left text-primary font-semibold">Receipt No</th>
                    <th className="p-3 text-left text-primary font-semibold">Date</th>
                    <th className="p-3 text-left text-primary font-semibold">Name</th>
                    <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Description</th>
                    <th className="p-3 text-left text-primary font-semibold">Amount</th>
                    <th className="p-3 text-left text-primary font-semibold hidden sm:table-cell">Mode</th>
                    <th className="p-3 text-left text-primary font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCashFlows
                    .filter(f => tab === 'all' || f.type === tab)
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((flow) => (
                      <tr key={flow.id} className="border-b border-border hover:bg-muted/50">
                        <td className="p-3 font-mono text-xs">{flow.receiptNo || 'N/A'}</td>
                        <td className="p-3">{new Date(flow.date).toLocaleDateString()}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            {flow.type === 'inflow' ? (
                              <ArrowUpCircle className="w-4 h-4 text-success" />
                            ) : (
                              <ArrowDownCircle className="w-4 h-4 text-destructive" />
                            )}
                            <div>
                              <span>{flow.name}</span>
                              {flow.clientId && (
                                <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Client</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 hidden md:table-cell">{flow.description}</td>
                        <td className={`p-3 font-medium ${flow.type === 'inflow' ? 'text-success' : 'text-destructive'}`}>
                          {flow.type === 'inflow' ? '+' : '-'}₦{flow.amount.toLocaleString()}
                          {flow.clientBalance !== undefined && (
                            <div className="text-xs text-warning">Bal: ₦{flow.clientBalance.toLocaleString()}</div>
                          )}
                        </td>
                        <td className="p-3 hidden sm:table-cell">{flow.paymentMode}</td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => viewReceipt(flow)} title="View Receipt">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => { setReceiptData(flow); handlePrintReceipt(); }} title="Print">
                              <Printer className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleExportPDF(flow)} title="Export PDF">
                              <FileDown className="w-4 h-4" />
                            </Button>
                            {flow.clientEmail && (
                              <Button size="sm" variant="ghost" onClick={() => handleEmailReceipt(flow)} title="Send Email">
                                <Mail className="w-4 h-4 text-primary" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              
              {filteredCashFlows.filter(f => tab === 'all' || f.type === tab).length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  {searchTerm ? 'No matching transactions found' : `No ${tab === 'all' ? 'transactions' : tab + 's'} recorded yet`}
                </div>
              )}
            </div>
          </TabsContent>
        ))}

        {/* Client Payment History Tab */}
        <TabsContent value="clients">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">View payment history for each client</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {clientsWithPayments.map(client => {
                const totalPaid = getClientPayments(client.id);
                const balance = (client.packageAmount || 0) - totalPaid;
                const clientPayments = cashFlows.filter(cf => cf.clientId === client.id);
                const lastPaymentDate = clientPayments.length > 0 
                  ? new Date(Math.max(...clientPayments.map(p => new Date(p.date).getTime())))
                  : null;
                
                return (
                  <div key={client.id} className="p-4 border border-border rounded-lg hover:border-primary/50 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-primary">{client.name}</h4>
                        <p className="text-xs text-muted-foreground">{client.email}</p>
                        <p className="text-xs text-muted-foreground">{client.phone}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => openPaymentHistory(client.id)}>
                        <History className="w-4 h-4 mr-1" />
                        History
                      </Button>
                    </div>
                    
                    {/* Client Details */}
                    <div className="bg-muted/50 rounded p-2 mb-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Package:</span>
                        <span className="font-medium">{client.package || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Department:</span>
                        <span className="font-medium">{client.currentDepartment || 'N/A'}</span>
                      </div>
                      {lastPaymentDate && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Last Payment:</span>
                          <span className="font-medium">{lastPaymentDate.toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Package Amount:</span>
                        <span className="font-medium">₦{(client.packageAmount || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total Paid:</span>
                        <span className="font-medium text-success">₦{totalPaid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Payments Count:</span>
                        <span className="font-medium">{clientPayments.filter(p => p.type === 'inflow').length}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="text-muted-foreground">Balance:</span>
                        <span className={`font-bold ${balance > 0 ? 'text-warning' : 'text-success'}`}>
                          ₦{balance.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {clientsWithPayments.length === 0 && (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  No client payments recorded yet
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Record Cash Flow Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden min-h-0">
          <DialogHeader className="flex-shrink-0 pb-2 border-b">
            <DialogTitle>
              Record Cash {flowType === 'inflow' ? 'Inflow' : 'Outflow'}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 min-h-0 pr-4">
            <div className="space-y-4 py-2">
              {/* Client Selection (Optional) */}
              <div>
                <label className="text-sm font-medium mb-2 block">Select Client (Optional)</label>
                <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start">
                      <User className="w-4 h-4 mr-2" />
                      {selectedClient ? selectedClient.name : 'Search and select a client...'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search clients..." />
                      <CommandList>
                        <CommandEmpty>No clients found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem onSelect={() => { setSelectedClientId(null); setFormData(prev => ({ ...prev, name: '' })); setClientBalance(''); setClientSearchOpen(false); }}>
                            <span className="text-muted-foreground">-- No client (manual entry) --</span>
                          </CommandItem>
                          {clients.map(client => (
                            <CommandItem key={client.id} onSelect={() => handleClientSelect(client.id)}>
                              <div className="flex flex-col">
                                <span>{client.name}</span>
                                <span className="text-xs text-muted-foreground">{client.email} | Package: ₦{client.packageAmount?.toLocaleString()}</span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Show client balance info if selected */}
              {selectedClient && flowType === 'inflow' && (
                <div className="bg-muted p-3 rounded-lg space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Package Amount:</span>
                    <span className="font-medium">₦{selectedClient.packageAmount?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Paid:</span>
                    <span className="font-medium text-success">₦{getClientPayments(selectedClient.id).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1">
                    <span>Current Balance:</span>
                    <span className="font-medium text-warning">
                      ₦{((selectedClient.packageAmount || 0) - getClientPayments(selectedClient.id)).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-2 block">Name *</label>
                <Input
                  placeholder="Enter name/source"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={!!selectedClientId}
                />
              </div>

              {/* Client Balance Field (Optional) */}
              {flowType === 'inflow' && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Client Balance (Optional)</label>
                  <Input
                    type="number"
                    placeholder="Enter current balance before this payment"
                    value={clientBalance}
                    onChange={(e) => setClientBalance(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    If entered, receipt will show amount paid and remaining balance
                  </p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Textarea
                  placeholder="Enter description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="min-h-[80px] resize-none"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Amount (₦) *</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Mode of Payment *</label>
                <Select
                  value={formData.paymentMode}
                  onValueChange={(v) => setFormData({ ...formData, paymentMode: v as any })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="Cheques">Cheques</SelectItem>
                    <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    <SelectItem value="POS">POS</SelectItem>
                    <SelectItem value="Others">Others</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </ScrollArea>
          {/* Submit buttons outside ScrollArea - always visible */}
          <div className="flex gap-3 pt-4 border-t flex-shrink-0">
            <Button variant="outline" onClick={() => setShowDialog(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleSubmit} className="flex-1 bg-success hover:bg-success/90">
              Record {flowType === 'inflow' ? 'Inflow' : 'Outflow'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* New Receipt Dialog (after recording) */}
      <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Printer className="w-5 h-5" />
              {receiptData?.type === 'inflow' ? 'Payment Receipt' : 'Payment Voucher'}
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="flex-1">
          <div ref={receiptRef} className="receipt border-2 border-border rounded-lg p-6">
            <div className="header text-center border-b-2 border-border pb-4 mb-4">
              <div className="logo text-2xl font-bold text-primary">FLY CONNECT GLOBAL</div>
              <div className="text-sm text-muted-foreground">Immigration & Education Consultants</div>
              <div className="text-xs text-muted-foreground mt-1">Email: info@flyconnect.com</div>
            </div>
            
            <div className="text-center mb-4">
              <div className="text-lg font-semibold">
                {receiptData?.type === 'inflow' ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER'}
              </div>
              <div className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block mt-1">
                {receiptData?.receiptNo}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                Date: {receiptData?.date ? new Date(receiptData.date).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            
            <div className="details space-y-3">
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">{receiptData?.type === 'inflow' ? 'Received From:' : 'Paid To:'}</span>
                <span>{receiptData?.name}</span>
              </div>
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">Description:</span>
                <span>{receiptData?.description || 'N/A'}</span>
              </div>
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">Payment Mode:</span>
                <span>{receiptData?.paymentMode}</span>
              </div>
            </div>
            
            <div className="amount text-center my-6">
              <div className="text-sm text-muted-foreground">
                {receiptData?.type === 'inflow' ? 'Amount Received' : 'Amount Paid'}
              </div>
              <div className={`text-3xl font-bold ${receiptData?.type === 'inflow' ? 'text-success' : 'text-destructive'}`}>
                ₦{receiptData?.amount?.toLocaleString()}
              </div>
            </div>

            {receiptData?.type === 'inflow' && receiptData?.clientBalance !== undefined && (
              <div className="balance text-center my-4 p-3 bg-warning/10 rounded-lg border border-warning/30">
                <div className="text-sm text-muted-foreground">Total Paid</div>
                <div className="text-lg font-bold text-success">
                  ₦{receiptData?.amountPaid?.toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground mt-2">Balance Remaining</div>
                <div className="text-xl font-bold text-warning">
                  ₦{receiptData?.clientBalance?.toLocaleString()}
                </div>
              </div>
            )}
            
            <div className="footer text-center mt-6 pt-4 border-t border-border">
              <div className="text-sm font-medium">
                {receiptData?.type === 'inflow' ? 'Received By:' : 'Processed By:'} {receiptData?.recordedBy}
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                {receiptData?.type === 'inflow' ? 'Thank you for your payment!' : 'Payment processed successfully'}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowReceiptDialog(false)}>
              Close
            </Button>
            {receiptData?.clientEmail && (
              <Button variant="outline" onClick={() => handleEmailReceipt(receiptData)}>
                <Mail className="w-4 h-4 mr-1" />
                Email
              </Button>
            )}
            <Button variant="outline" onClick={() => receiptData && handleExportPDF(receiptData)}>
              <FileDown className="w-4 h-4 mr-1" />
              PDF
            </Button>
            <Button onClick={handlePrintReceipt}>
              <Printer className="w-4 h-4 mr-1" />
              Print
            </Button>
          </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* View Receipt Dialog (for existing receipts) */}
      <Dialog open={showViewReceiptDialog} onOpenChange={setShowViewReceiptDialog}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              {receiptData?.type === 'inflow' ? 'Payment Receipt' : 'Payment Voucher'} - {receiptData?.receiptNo}
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="flex-1">
          <div ref={receiptRef} className="receipt border-2 border-border rounded-lg p-6">
            <div className="header text-center border-b-2 border-border pb-4 mb-4">
              <div className="logo text-2xl font-bold text-primary">FLY CONNECT GLOBAL</div>
              <div className="text-sm text-muted-foreground">Immigration & Education Consultants</div>
              <div className="text-xs text-muted-foreground mt-1">Email: info@flyconnect.com</div>
            </div>
            
            <div className="text-center mb-4">
              <div className="text-lg font-semibold">
                {receiptData?.type === 'inflow' ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER'}
              </div>
              <div className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block mt-1">
                {receiptData?.receiptNo}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                Date: {receiptData?.date ? new Date(receiptData.date).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            
            <div className="details space-y-3">
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">{receiptData?.type === 'inflow' ? 'Received From:' : 'Paid To:'}</span>
                <span>{receiptData?.name}</span>
              </div>
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">Description:</span>
                <span>{receiptData?.description || 'N/A'}</span>
              </div>
              <div className="row flex justify-between py-2 border-b border-dashed border-border">
                <span className="label font-medium">Payment Mode:</span>
                <span>{receiptData?.paymentMode}</span>
              </div>
            </div>
            
            <div className="amount text-center my-6">
              <div className="text-sm text-muted-foreground">
                {receiptData?.type === 'inflow' ? 'Amount Received' : 'Amount Paid'}
              </div>
              <div className={`text-3xl font-bold ${receiptData?.type === 'inflow' ? 'text-success' : 'text-destructive'}`}>
                ₦{receiptData?.amount?.toLocaleString()}
              </div>
            </div>

            {receiptData?.type === 'inflow' && receiptData?.clientBalance !== undefined && (
              <div className="balance text-center my-4 p-3 bg-warning/10 rounded-lg border border-warning/30">
                <div className="text-sm text-muted-foreground">Total Paid (at time of payment)</div>
                <div className="text-lg font-bold text-success">
                  ₦{receiptData?.amountPaid?.toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground mt-2">Balance (at time of payment)</div>
                <div className="text-xl font-bold text-warning">
                  ₦{receiptData?.clientBalance?.toLocaleString()}
                </div>
              </div>
            )}
            
            <div className="footer text-center mt-6 pt-4 border-t border-border">
              <div className="text-sm font-medium">
                {receiptData?.type === 'inflow' ? 'Received By:' : 'Processed By:'} {receiptData?.recordedBy}
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                {receiptData?.type === 'inflow' ? 'Thank you for your payment!' : 'Payment processed successfully'}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            <Button variant="outline" onClick={() => setShowViewReceiptDialog(false)}>
              Close
            </Button>
            {receiptData?.clientEmail && (
              <Button variant="outline" onClick={() => handleEmailReceipt(receiptData)}>
                <Mail className="w-4 h-4 mr-1" />
                Email
              </Button>
            )}
            <Button variant="outline" onClick={() => receiptData && handleExportPDF(receiptData)}>
              <FileDown className="w-4 h-4 mr-1" />
              PDF
            </Button>
            <Button onClick={handlePrintReceipt}>
              <Printer className="w-4 h-4 mr-1" />
              Reprint
            </Button>
          </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Client Payment History Dialog */}
      <Dialog open={showPaymentHistoryDialog} onOpenChange={setShowPaymentHistoryDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              Payment History - {historyClient?.name}
            </DialogTitle>
          </DialogHeader>
          
          {historyClient && (
            <div className="space-y-4">
              {/* Client Summary */}
              <div className="bg-muted p-4 rounded-lg grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-xs text-muted-foreground">Package Amount</div>
                  <div className="font-bold text-lg">₦{(historyClient.packageAmount || 0).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Total Paid</div>
                  <div className="font-bold text-lg text-success">₦{getClientPayments(historyClient.id).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Balance</div>
                  <div className={`font-bold text-lg ${(historyClient.packageAmount || 0) - getClientPayments(historyClient.id) > 0 ? 'text-warning' : 'text-success'}`}>
                    ₦{((historyClient.packageAmount || 0) - getClientPayments(historyClient.id)).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Payment History Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted">
                      <th className="p-2 text-left">Receipt No</th>
                      <th className="p-2 text-left">Date</th>
                      <th className="p-2 text-left">Description</th>
                      <th className="p-2 text-right">Amount</th>
                      <th className="p-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedClientHistory.map(payment => (
                      <tr key={payment.id} className="border-b border-border">
                        <td className="p-2 font-mono text-xs">{payment.receiptNo}</td>
                        <td className="p-2">{new Date(payment.date).toLocaleDateString()}</td>
                        <td className="p-2">{payment.description || '-'}</td>
                        <td className={`p-2 text-right font-medium ${payment.type === 'inflow' ? 'text-success' : 'text-destructive'}`}>
                          {payment.type === 'inflow' ? '+' : '-'}₦{payment.amount.toLocaleString()}
                        </td>
                        <td className="p-2 text-center">
                          <div className="flex justify-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => viewReceipt(payment)}>
                              <Eye className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleExportPDF(payment)}>
                              <FileDown className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {selectedClientHistory.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">No payment history found</div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CashFlowModule;
