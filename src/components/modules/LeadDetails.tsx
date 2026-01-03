import React, { useState, useRef, useEffect } from 'react';
import { Lead, Department } from '@/types/crm';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Phone, Mail, MessageCircle, UserCheck, Send, Mic, Square, ChevronDown, ChevronUp, Upload } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface LeadDetailsProps {
  lead: Lead;
  onBack: () => void;
}

const LeadDetails: React.FC<LeadDetailsProps> = ({ lead, onBack }) => {
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  const [isSummaryOpen, setIsSummaryOpen] = useState(true);
  const [documents, setDocuments] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const { updateLead, addClient, addNotification, currentUser, users, transferLead } = useApp();
  const { toast } = useToast();

  // Check if user can convert to client (Only BDO can convert, and lead must not already be converted)
  const canConvertToClient = currentUser?.department === 'Business Development Office' && lead.status !== 'Converted';
  
  // Check if user can transfer - Customer Care and Marketing can transfer to BDO (and lead must not already be transferred or converted)
  const canTransfer = (currentUser?.department === 'Customer Care' || currentUser?.department === 'Marketing') && lead.status !== 'Transferred' && lead.status !== 'Converted';

  // Get days on queue
  const getDaysOnQueue = () => {
    if (!lead.assignedAt) return 0;
    const now = new Date();
    const assigned = new Date(lead.assignedAt);
    const diffTime = Math.abs(now.getTime() - assigned.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Generate summary from activities
  const generateSummary = () => {
    const notes = lead.activities.filter(a => ['note', 'call', 'voice_note'].includes(a.type));
    if (notes.length === 0) return 'No activity summary available yet.';
    
    const recentNotes = notes.slice(-3).map(n => n.content).join(' | ');
    return recentNotes || 'No activity summary available yet.';
  };

  const handleAddNote = () => {
    if (!note.trim()) return;
    
    const newActivity = {
      id: Date.now().toString(),
      type: 'note' as const,
      content: note,
      timestamp: new Date(),
      user: currentUser?.name || 'Unknown User',
      userId: currentUser?.id,
    };
    
    updateLead(lead.id, { 
      activities: [...lead.activities, newActivity],
      lastActivity: new Date(),
    });
    setNote('');
    toast({ title: 'Note added successfully' });
  };

  const handleConvertToClient = () => {
    if (!canConvertToClient) {
      toast({ title: 'Error', description: 'Customer Care cannot convert leads to clients', variant: 'destructive' });
      return;
    }
    
    addClient({
      leadId: lead.id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      package: lead.package,
      packageAmount: 2000000,
      amountPaid: 0,
      balance: 2000000,
      invoiceNo: `FCG-${Date.now().toString().slice(-6)}`,
      assignedTo: currentUser?.id,
    });
    updateLead(lead.id, { status: 'Converted' });
    addNotification({
      type: 'client',
      message: `${lead.name} has been converted to a client by ${currentUser?.name}`,
      read: false,
      targetModule: 'clients-list',
      targetId: lead.id,
    });
    toast({ title: 'Lead converted to client!' });
    onBack();
  };

  const handleTransfer = () => {
    if (!transferDept) {
      toast({ title: 'Error', description: 'Please select a department', variant: 'destructive' });
      return;
    }

    if (!transferUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }

    transferLead(lead.id, transferDept, transferUserId);
    toast({ title: 'Lead transferred successfully!' });
    setShowTransferDialog(false);
    onBack();
  };

  const handleCall = () => {
    window.open(`tel:${lead.phone}`);
    const newActivity = {
      id: Date.now().toString(),
      type: 'call' as const,
      content: 'Phone call initiated',
      timestamp: new Date(),
      user: currentUser?.name || 'Unknown User',
      userId: currentUser?.id,
    };
    updateLead(lead.id, { 
      activities: [...lead.activities, newActivity],
      lastActivity: new Date(),
    });
  };

  const handleWhatsApp = () => {
    const phoneNumber = lead.phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phoneNumber}`, '_blank');
    
    const newActivity = {
      id: Date.now().toString(),
      type: 'whatsapp' as const,
      content: 'WhatsApp message initiated',
      timestamp: new Date(),
      user: currentUser?.name || 'Unknown User',
      userId: currentUser?.id,
    };
    updateLead(lead.id, { 
      activities: [...lead.activities, newActivity],
      lastActivity: new Date(),
    });
  };

  const handleEmail = () => {
    window.open(`mailto:${lead.email}`);
    const newActivity = {
      id: Date.now().toString(),
      type: 'email' as const,
      content: 'Email initiated',
      timestamp: new Date(),
      user: currentUser?.name || 'Unknown User',
      userId: currentUser?.id,
    };
    updateLead(lead.id, { 
      activities: [...lead.activities, newActivity],
      lastActivity: new Date(),
    });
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

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        
        // Use Web Speech API for transcription
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
          toast({ title: 'Recording saved', description: 'Voice note recorded. Please type the transcription manually or use voice typing.' });
        }
        
        // Add voice note activity
        const newActivity = {
          id: Date.now().toString(),
          type: 'voice_note' as const,
          content: `Voice note recorded (${Math.ceil(audioBlob.size / 1024)}KB)`,
          timestamp: new Date(),
          user: currentUser?.name || 'Unknown User',
          userId: currentUser?.id,
        };
        updateLead(lead.id, { 
          activities: [...lead.activities, newActivity],
          lastActivity: new Date(),
        });
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast({ title: 'Recording started', description: 'Speak now...' });

      // Start speech recognition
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
    if (files) {
      const newDocs = Array.from(files);
      setDocuments(prev => [...prev, ...newDocs]);
      
      // Add to lead documents
      const newDocuments = newDocs.map(file => ({
        id: Date.now().toString() + Math.random(),
        name: file.name,
        url: URL.createObjectURL(file),
        uploadedAt: new Date(),
      }));
      
      updateLead(lead.id, {
        documents: [...lead.documents, ...newDocuments],
      });
      
      toast({ title: 'Documents uploaded', description: `${newDocs.length} file(s) uploaded` });
    }
  };

  const departmentUsers = users.filter(u => u.department === transferDept);

  return (
    <div className="module-card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Leads
        </Button>
        
        <div className="flex flex-wrap gap-2">
          {canConvertToClient && (
            <Button onClick={handleConvertToClient} className="bg-success hover:bg-success/90">
              <UserCheck className="w-4 h-4 mr-2" />
              Convert to Client
            </Button>
          )}
          {canTransfer && (
            <Button variant="outline" className="bg-warning/10 hover:bg-warning/20 text-warning" onClick={() => setShowTransferDialog(true)}>
              <Send className="w-4 h-4 mr-2" />
              Transfer Lead
            </Button>
          )}
          <Button onClick={handleCall} className="bg-success hover:bg-success/90">
            <Phone className="w-4 h-4 mr-2" />
            Call
          </Button>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-primary mb-6">Lead Details</h2>

      {/* Collapsible Summary */}
      <Collapsible open={isSummaryOpen} onOpenChange={setIsSummaryOpen} className="mb-6">
        <CollapsibleTrigger asChild>
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 cursor-pointer hover:bg-primary/10 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-primary">Lead Summary</h3>
                <p className="text-sm text-muted-foreground">
                  {lead.name} | {lead.package} | {getDaysOnQueue()} days on queue
                </p>
              </div>
              {isSummaryOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2">
          <div className="bg-muted rounded-lg p-4 space-y-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">Name:</span>
                <p className="font-medium">{lead.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Package:</span>
                <p className="font-medium">{lead.package}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Days on Queue:</span>
                <p className="font-medium">{getDaysOnQueue()} days</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Status:</span>
                <p className="font-medium">{lead.status}</p>
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Discussion Summary:</span>
              <p className="text-sm mt-1">{generateSummary()}</p>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Full Name', value: lead.name },
          { label: 'Gender', value: lead.gender },
          { label: 'Package', value: lead.package },
          { label: 'Age', value: lead.age },
          { label: 'Country', value: lead.country },
          { label: 'State', value: lead.state },
          { label: 'WhatsApp', value: lead.phone },
          { label: 'Email', value: lead.email },
          { label: 'Status', value: lead.status },
          { label: 'Created By', value: lead.createdBy },
          { label: 'Source', value: lead.source },
          { label: 'Created Date', value: new Date(lead.createdAt).toLocaleDateString() },
        ].map((item, index) => (
          <div key={index} className="info-card">
            <label className="text-sm font-semibold text-primary block mb-1">{item.label}</label>
            <div className="text-foreground">{item.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-muted rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-primary mb-3">Document Management</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input 
            ref={fileInputRef}
            type="file" 
            className="hidden" 
            multiple 
            onChange={handleFileUpload}
          />
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" />
            Upload Documents
          </Button>
        </div>
        <div className="mt-3">
          {lead.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet</p>
          ) : (
            <div className="space-y-2">
              {lead.documents.map((doc, idx) => (
                <div key={idx} className="flex items-center justify-between bg-card p-2 rounded">
                  <span className="text-sm">{doc.name}</span>
                  <span className="text-xs text-muted-foreground">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mb-6">
        <h3 className="font-semibold text-primary mb-3">Activity Log</h3>
        <div className="bg-muted rounded-lg p-4 max-h-64 overflow-y-auto">
          {lead.activities.length === 0 ? (
            <p className="text-muted-foreground text-center">No activities recorded yet</p>
          ) : (
            <div className="space-y-3">
              {lead.activities.map((activity) => (
                <div key={activity.id} className="border-b border-border pb-3 last:border-0">
                  <div className="flex justify-between items-start">
                    <span className="font-medium capitalize">{activity.type.replace('_', ' ')}</span>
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
      </div>

      {isRecording && (
        <div className="bg-muted rounded-lg p-5 mb-6 text-center border-2 border-primary">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
            <span className="font-semibold text-destructive">Recording in progress...</span>
          </div>
          <p className="text-sm text-muted-foreground mb-4">Speak now - your voice will be transcribed to text</p>
          <div className="flex justify-center gap-3">
            <Button onClick={stopRecording} variant="destructive">
              <Square className="w-4 h-4 mr-2" />
              Stop Recording
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <Textarea
          placeholder="Enter activity note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleAddNote}>Add Note</Button>
          <Button 
            onClick={isRecording ? stopRecording : startRecording} 
            className={isRecording ? "bg-destructive hover:bg-destructive/90" : "bg-purple-600 hover:bg-purple-700"}
          >
            {isRecording ? <Square className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
            {isRecording ? 'Stop' : 'Voice Note'}
          </Button>
          <Button onClick={handleEmail} className="bg-info hover:bg-info/90">
            <Mail className="w-4 h-4 mr-2" />
            Email Lead
          </Button>
          <Button onClick={handleWhatsApp} className="bg-green-500 hover:bg-green-600">
            <MessageCircle className="w-4 h-4 mr-2" />
            WhatsApp
          </Button>
        </div>
      </div>

      {/* Transfer Dialog */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select Department</label>
              <Select value={transferDept} onValueChange={(v) => setTransferDept(v as Department)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {/* Customer Care can ONLY transfer to BDO */}
                  {currentUser?.department === 'Customer Care' ? (
                    <SelectItem value="Business Development Office">Business Development Office</SelectItem>
                  ) : (
                    <>
                      <SelectItem value="Business Development Office">Business Development Office</SelectItem>
                      <SelectItem value="Customer Care">Customer Care</SelectItem>
                      <SelectItem value="Admission">Admission</SelectItem>
                      <SelectItem value="Visa">Visa</SelectItem>
                      <SelectItem value="Finance">Finance</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            {transferDept && departmentUsers.length > 0 && (
              <div>
                <label className="text-sm font-medium mb-2 block">Assign to User (Required)</label>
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
              <Button variant="outline" onClick={() => setShowTransferDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleTransfer} className="flex-1" disabled={!transferDept || !transferUserId}>
                Transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LeadDetails;
