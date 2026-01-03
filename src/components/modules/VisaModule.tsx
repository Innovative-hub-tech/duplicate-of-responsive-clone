import React, { useState, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Upload, Phone, Mail, Send, CheckCircle, XCircle, RefreshCw, Mic, Square, MessageCircle, Eye, FileText, Clock, User, ArrowLeft, ArrowRight, FolderOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Client, Department, Activity } from '@/types/crm';

const VisaModule: React.FC = () => {
  const { clients, updateClient, transferClient, leads, currentUser, users, addNotification, updateLead } = useApp();
  const { toast } = useToast();
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferClientId, setTransferClientId] = useState('');
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Filter clients for visa department - only show clients assigned to this user
  const visaClients = clients.filter(c => 
    c.currentDepartment === 'Visa' && c.assignedTo === currentUser?.id
  );

  const visaStages = [
    { id: 1, title: 'Document Preparation', description: 'Collect and verify all required documents', color: 'border-info bg-info/5' },
    { id: 2, title: 'Visa Application', description: 'Submit visa application to embassy', color: 'border-warning bg-warning/5' },
    { id: 3, title: 'Biometrics', description: 'Biometrics appointment scheduling', color: 'border-purple-500 bg-purple-500/5' },
    { id: 4, title: 'Decision', description: 'Final visa decision', color: 'border-success bg-success/5' },
  ];

  const getClientsForStage = (stage: number) => {
    // Clients transferred to Visa automatically appear in stage 1 (Document Preparation)
    if (stage === 1) return visaClients.filter(c => c.visaStage === 1 || !c.visaStage);
    return visaClients.filter(c => c.visaStage === stage);
  };

  const getLead = (client: Client) => leads.find(l => l.id === client.leadId);

  const getClientActivities = (client: Client) => {
    const lead = getLead(client);
    return lead?.activities || [];
  };

  const getClientDocuments = (client: Client) => {
    const lead = getLead(client);
    return lead?.documents || [];
  };

  const getDaysOnQueue = (date?: Date) => {
    if (!date) return 0;
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - new Date(date).getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const departmentUsers = users.filter(u => u.department === transferDept && u.status === 'active');

  const handleUpdateStage = (clientId: string, newStage: number) => {
    updateClient(clientId, { visaStage: newStage, lastActivity: new Date() });
    
    // Add activity log for stage change
    const client = clients.find(c => c.id === clientId);
    if (client) {
      const lead = getLead(client);
      if (lead) {
        const newActivity: Activity = {
          id: Date.now().toString(),
          type: 'status_change',
          content: `Moved to ${visaStages.find(s => s.id === newStage)?.title}`,
          timestamp: new Date(),
          user: currentUser?.name || 'Unknown User',
          userId: currentUser?.id,
        };
        updateLead(lead.id, { 
          activities: [...lead.activities, newActivity],
          lastActivity: new Date(),
        });
      }
    }
    
    toast({ title: 'Stage updated', description: `Client moved to ${visaStages.find(s => s.id === newStage)?.title}` });
  };

  const handleVisaDecision = (clientId: string, decision: 'approved' | 'rejected' | 'reapply') => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      const lead = getLead(client);
      if (lead) {
        const newActivity: Activity = {
          id: Date.now().toString(),
          type: 'status_change',
          content: `Visa ${decision === 'approved' ? 'APPROVED' : decision === 'rejected' ? 'REJECTED' : 'marked for RE-APPLICATION'}`,
          timestamp: new Date(),
          user: currentUser?.name || 'Unknown User',
          userId: currentUser?.id,
        };
        updateLead(lead.id, { 
          activities: [...lead.activities, newActivity],
          lastActivity: new Date(),
        });
      }
    }
    
    updateClient(clientId, { lastActivity: new Date() });
    toast({ 
      title: `Visa ${decision}`, 
      description: decision === 'approved' 
        ? 'Congratulations! Visa has been approved.' 
        : decision === 'rejected' 
        ? 'Unfortunately, the visa was rejected.'
        : 'Client needs to re-apply for visa.'
    });
    
    if (decision === 'approved') {
      openTransferDialog(clientId);
    }
  };

  const handleTransfer = () => {
    if (!transferDept || !transferClientId) {
      toast({ title: 'Error', description: 'Please select a department', variant: 'destructive' });
      return;
    }

    if (!transferUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }

    const client = clients.find(c => c.id === transferClientId);
    transferClient(transferClientId, transferDept, transferUserId);
    addNotification({
      type: 'client',
      message: `Client ${client?.name} transferred to ${transferDept} - ${users.find(u => u.id === transferUserId)?.name || 'User'}`,
      read: false,
      targetModule: transferDept.toLowerCase().replace(/ /g, '-'),
      targetId: transferClientId,
      userId: transferUserId,
    });
    toast({ title: `Client transferred to ${transferDept}` });
    setShowTransferDialog(false);
    setTransferClientId('');
    setTransferDept('');
    setTransferUserId('');
    setSelectedClient(null);
  };

  const openTransferDialog = (clientId: string) => {
    setTransferClientId(clientId);
    setShowTransferDialog(true);
  };

  const handleAddNote = (client: Client) => {
    if (!note.trim()) return;
    
    const lead = getLead(client);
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
    
    updateClient(client.id, { lastActivity: new Date() });
    setNote('');
    toast({ title: 'Note added successfully' });
  };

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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, client: Client) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const lead = getLead(client);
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
        
        // Add activity for document upload
        const newActivity: Activity = {
          id: Date.now().toString(),
          type: 'note',
          content: `Uploaded ${files.length} document(s): ${Array.from(files).map(f => f.name).join(', ')}`,
          timestamp: new Date(),
          user: currentUser?.name || 'Unknown User',
          userId: currentUser?.id,
        };
        updateLead(lead.id, { 
          activities: [...lead.activities, newActivity],
          documents: [...lead.documents, ...newDocs],
        });
      }
      updateClient(client.id, { lastActivity: new Date() });
      toast({ title: 'Documents uploaded', description: `${files.length} file(s) uploaded` });
    }
  };

  const handleCall = (phone: string) => window.open(`tel:${phone}`);
  const handleEmail = (email: string) => window.open(`mailto:${email}`);
  const handleWhatsApp = (phone: string) => {
    const phoneNumber = phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phoneNumber}`, '_blank');
  };

  const requiredDocuments = [
    'Passport (Valid)',
    'Bank Statement (6 months)',
    'Employment/Sponsor Letter',
    'Admission Letter',
    'Proof of Accommodation',
    'Travel Insurance',
    'TB Test Certificate',
    'Police Clearance',
  ];

  const stageClients = getClientsForStage(selectedStage);
  const currentStage = visaStages.find(s => s.id === selectedStage);

  return (
    <div className="h-full flex flex-col lg:flex-row gap-4">
      {/* Left Pane - Stage Selection & Client List */}
      <div className="w-full lg:w-1/3 flex flex-col gap-4">
        {/* Stage Tabs */}
        <div className="module-card p-4">
          <h2 className="text-xl font-bold text-primary mb-4">Visa Processing</h2>
          <div className="space-y-2">
            {visaStages.map((stage) => (
              <button
                key={stage.id}
                onClick={() => { setSelectedStage(stage.id); setSelectedClient(null); }}
                className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                  selectedStage === stage.id 
                    ? `${stage.color} border-primary` 
                    : 'border-border hover:border-primary/50 bg-card'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-sm">Stage {stage.id}: {stage.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{stage.description}</div>
                  </div>
                  <div className="bg-primary text-primary-foreground text-sm font-bold rounded-full w-7 h-7 flex items-center justify-center">
                    {getClientsForStage(stage.id).length}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Client List for Selected Stage */}
        <div className="module-card p-4 flex-1 overflow-hidden">
          <h3 className="font-semibold text-primary mb-3 flex items-center gap-2">
            <User className="w-4 h-4" />
            {currentStage?.title} ({stageClients.length})
          </h3>
          
          <ScrollArea className="h-[calc(100%-2rem)]">
            <div className="space-y-2 pr-2">
              {stageClients.map((client) => (
                <div
                  key={client.id}
                  className={`p-3 rounded-lg border transition-all ${
                    selectedClient?.id === client.id 
                      ? 'border-primary bg-primary/5' 
                      : 'border-border hover:border-primary/50 bg-card'
                  }`}
                >
                  <div 
                    onClick={() => setSelectedClient(client)}
                    className="cursor-pointer"
                  >
                    <div className="font-medium">{client.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {client.package} • {getDaysOnQueue(client.assignedAt)} days
                    </div>
                    {client.financeCleared && (
                      <div className="flex items-center gap-1 mt-1">
                        <CheckCircle className="w-3 h-3 text-success" />
                        <span className="text-xs text-success">Finance Cleared</span>
                      </div>
                    )}
                    {client.transferredFrom && (
                      <div className="text-xs text-info mt-1">From: {client.transferredFrom}</div>
                    )}
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full mt-2 text-xs"
                    onClick={(e) => { e.stopPropagation(); openTransferDialog(client.id); }}
                  >
                    <Send className="w-3 h-3 mr-1" />
                    Transfer
                  </Button>
                </div>
              ))}
              
              {stageClients.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No clients at this stage</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Right Pane - Client Details */}
      <div className="w-full lg:w-2/3 flex flex-col">
        {selectedClient ? (
          <div className="module-card p-4 flex-1 overflow-hidden flex flex-col">
            {/* Client Header */}
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-border">
              <div>
                <h2 className="text-xl font-bold text-primary">{selectedClient.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm text-muted-foreground">{selectedClient.email}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-sm text-muted-foreground">{selectedClient.phone}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded">
                  Stage {selectedStage}: {currentStage?.title}
                </span>
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="space-y-4 pr-2">
                {/* Finance & Transfer Info */}
                <div className="flex flex-wrap gap-2">
                  {selectedClient.financeCleared && (
                    <div className="bg-success/10 border border-success rounded-lg px-3 py-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-success" />
                      <span className="text-success text-sm font-medium">Finance Verified by {selectedClient.financeClearedBy}</span>
                    </div>
                  )}
                  {selectedClient.transferredFrom && (
                    <div className="bg-info/10 border border-info rounded-lg px-3 py-2">
                      <span className="text-info text-sm">Transferred from: {selectedClient.transferredFrom}</span>
                    </div>
                  )}
                </div>

                {/* Client Summary */}
                <div className="bg-muted rounded-lg p-4">
                  <h4 className="font-semibold text-primary mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Client Information
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Package:</span>
                      <p className="font-medium">{selectedClient.package}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Invoice:</span>
                      <p className="font-medium">{selectedClient.invoiceNo}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Amount Paid:</span>
                      <p className="font-medium text-success">₦{selectedClient.amountPaid.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Balance:</span>
                      <p className="font-medium text-warning">₦{selectedClient.balance.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Days on Queue:</span>
                      <p className="font-medium">{getDaysOnQueue(selectedClient.assignedAt)}</p>
                    </div>
                  </div>
                </div>

                {/* Stage-Specific Content */}
                {selectedStage === 1 && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <h4 className="font-semibold text-primary mb-3">Required Documents Checklist</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {requiredDocuments.map((doc, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-2 bg-muted rounded">
                          <Checkbox id={`doc-${selectedClient.id}-${idx}`} />
                          <label htmlFor={`doc-${selectedClient.id}-${idx}`} className="text-sm cursor-pointer flex-1">{doc}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedStage === 2 && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <h4 className="font-semibold text-primary mb-3">Visa Application Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Application Date</Label>
                        <Input type="date" className="mt-1" />
                      </div>
                      <div>
                        <Label>Reference Number</Label>
                        <Input placeholder="Enter reference number" className="mt-1" />
                      </div>
                    </div>
                  </div>
                )}

                {selectedStage === 3 && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <h4 className="font-semibold text-primary mb-3">Biometrics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Biometrics Date</Label>
                        <Input type="date" className="mt-1" />
                      </div>
                      <div>
                        <Label>Location</Label>
                        <Input placeholder="Enter location" className="mt-1" />
                      </div>
                      <div>
                        <Label>Time</Label>
                        <Input type="time" className="mt-1" />
                      </div>
                      <div>
                        <Label>Status</Label>
                        <Select>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="missed">Missed</SelectItem>
                            <SelectItem value="rescheduled">Rescheduled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {selectedStage === 4 && (
                  <div className="bg-card border border-border rounded-lg p-4">
                    <h4 className="font-semibold text-primary mb-3">Visa Decision</h4>
                    <div className="flex flex-wrap gap-2">
                      <Button className="bg-success hover:bg-success/90" onClick={() => handleVisaDecision(selectedClient.id, 'approved')}>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approved
                      </Button>
                      <Button variant="destructive" onClick={() => handleVisaDecision(selectedClient.id, 'rejected')}>
                        <XCircle className="w-4 h-4 mr-2" />
                        Rejected
                      </Button>
                      <Button className="bg-warning hover:bg-warning/90" onClick={() => handleVisaDecision(selectedClient.id, 'reapply')}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Re-Apply
                      </Button>
                    </div>
                  </div>
                )}

                {/* Document Upload Section */}
                <div className="bg-muted rounded-lg p-4">
                  <h4 className="font-semibold text-primary mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Documents ({getClientDocuments(selectedClient).length})
                  </h4>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    multiple
                    onChange={(e) => handleFileUpload(e, selectedClient)}
                  />
                  <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="mb-3">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Documents
                  </Button>
                  
                  {getClientDocuments(selectedClient).length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {getClientDocuments(selectedClient).map((doc, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-card p-2 rounded border border-border">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            <span className="text-sm">{doc.name}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
                  )}
                </div>

                {/* Activity Log */}
                <Collapsible defaultOpen className="bg-muted rounded-lg overflow-hidden">
                  <CollapsibleTrigger asChild>
                    <div className="p-4 cursor-pointer hover:bg-muted/80">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-primary flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Activity Log ({getClientActivities(selectedClient).length})
                        </h4>
                        <ChevronDown className="w-5 h-5" />
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-4 pb-4 max-h-60 overflow-y-auto">
                      {getClientActivities(selectedClient).length === 0 ? (
                        <p className="text-muted-foreground text-center py-4">No activities recorded yet</p>
                      ) : (
                        <div className="space-y-3">
                          {getClientActivities(selectedClient).slice().reverse().map((activity) => (
                            <div key={activity.id} className="bg-card border border-border rounded-lg p-3">
                              <div className="flex justify-between items-start mb-1">
                                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded capitalize">
                                  {activity.type.replace('_', ' ')}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(activity.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm mt-1">{activity.content}</p>
                              <p className="text-xs text-muted-foreground mt-1">By: {activity.user}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Add Note Section */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h4 className="font-semibold text-primary mb-3">Add Note</h4>
                  
                  {isRecording && (
                    <div className="bg-destructive/10 border border-destructive rounded-lg p-3 mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
                        <span className="text-sm font-medium text-destructive">Recording...</span>
                      </div>
                      <Button size="sm" variant="destructive" onClick={stopRecording}>
                        <Square className="w-3 h-3 mr-1" />
                        Stop
                      </Button>
                    </div>
                  )}
                  
                  <Textarea 
                    placeholder="Enter activity note..." 
                    value={note} 
                    onChange={(e) => setNote(e.target.value)} 
                    rows={3}
                    className="mb-3"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => handleAddNote(selectedClient)} disabled={!note.trim()}>
                      Add Note
                    </Button>
                    <Button 
                      onClick={isRecording ? stopRecording : startRecording} 
                      variant="outline"
                      className={isRecording ? "border-destructive text-destructive" : ""}
                    >
                      {isRecording ? <Square className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                      {isRecording ? 'Stop' : 'Voice Note'}
                    </Button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 pb-4">
                  <Button onClick={() => handleCall(selectedClient.phone)} variant="outline" className="bg-success/10">
                    <Phone className="w-4 h-4 mr-2" />
                    Call
                  </Button>
                  <Button onClick={() => handleEmail(selectedClient.email)} variant="outline" className="bg-info/10">
                    <Mail className="w-4 h-4 mr-2" />
                    Email
                  </Button>
                  <Button onClick={() => handleWhatsApp(selectedClient.phone)} className="bg-green-500 hover:bg-green-600">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    WhatsApp
                  </Button>
                  {selectedStage < 4 && (
                    <Button onClick={() => handleUpdateStage(selectedClient.id, selectedStage + 1)}>
                      <ArrowRight className="w-4 h-4 mr-2" />
                      Move to Next Stage
                    </Button>
                  )}
                  <Button onClick={() => openTransferDialog(selectedClient.id)} className="bg-primary hover:bg-primary/90">
                    <Send className="w-4 h-4 mr-2" />
                    Transfer Client
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </div>
        ) : (
          <div className="module-card p-8 flex-1 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Eye className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">Select a Client</h3>
              <p className="text-sm">Choose a client from the left panel to view their details, documents, and activities.</p>
            </div>
          </div>
        )}
      </div>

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
                  <SelectItem value="Finance">Finance</SelectItem>
                  <SelectItem value="Admission">Admission</SelectItem>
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

export default VisaModule;
