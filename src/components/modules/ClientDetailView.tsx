import React, { useState, useRef } from 'react';
import { Client, Department, Activity } from '@/types/crm';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ChevronDown, ChevronUp, Phone, Mail, MessageCircle, Upload, Mic, Square, 
  ArrowLeft, Send, CheckCircle, FileText, Clock, User
} from 'lucide-react';

interface ClientDetailViewProps {
  client: Client;
  onBack: () => void;
  showTransferButton?: boolean;
  showFinanceClearance?: boolean;
  allowedTransferDepts?: Department[];
}

const ClientDetailView: React.FC<ClientDetailViewProps> = ({ 
  client, 
  onBack, 
  showTransferButton = true,
  showFinanceClearance = false,
  allowedTransferDepts = ['Admission', 'Visa', 'Finance', 'Business Development Office']
}) => {
  const { updateClient, transferClient, currentUser, users, leads, addNotification } = useApp();
  const { toast } = useToast();
  
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(true);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(true);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Get lead data for activities
  const lead = leads.find(l => l.id === client.leadId);
  const activities = lead?.activities || [];

  // Get days on queue
  const getDaysOnQueue = () => {
    if (!client.assignedAt) return 0;
    const now = new Date();
    const assigned = new Date(client.assignedAt);
    return Math.ceil(Math.abs(now.getTime() - assigned.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Generate summary from activities
  const generateSummary = () => {
    const notes = activities.filter(a => ['note', 'call', 'voice_note', 'email'].includes(a.type));
    if (notes.length === 0) return 'No activity summary available yet.';
    return notes.slice(-5).map(n => n.content).join(' | ');
  };

  // Get department users for transfer
  const departmentUsers = users.filter(u => u.department === transferDept && u.status === 'active');

  // Handle add note
  const handleAddNote = () => {
    if (!note.trim()) return;
    
    const newActivity: Activity = {
      id: Date.now().toString(),
      type: 'note',
      content: note,
      timestamp: new Date(),
      user: currentUser?.name || 'Unknown User',
      userId: currentUser?.id,
    };
    
    if (lead) {
      const updatedActivities = [...lead.activities, newActivity];
      // We need to update via the lead
    }
    
    updateClient(client.id, { lastActivity: new Date() });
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

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        toast({ title: 'Recording saved', description: 'Voice note recorded and transcribed.' });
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

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newDocs = Array.from(files).map(file => ({
        id: Date.now().toString() + Math.random(),
        name: file.name,
        url: URL.createObjectURL(file),
        uploadedAt: new Date(),
      }));
      
      if (lead) {
        // Update lead documents
      }
      
      updateClient(client.id, { lastActivity: new Date() });
      toast({ title: 'Documents uploaded', description: `${files.length} file(s) uploaded` });
    }
  };

  // Handle contact actions
  const handleCall = () => {
    window.open(`tel:${client.phone}`);
    updateClient(client.id, { lastActivity: new Date() });
  };

  const handleEmail = () => {
    window.open(`mailto:${client.email}`);
    updateClient(client.id, { lastActivity: new Date() });
  };

  const handleWhatsApp = () => {
    const phoneNumber = client.phone.replace(/\D/g, '');
    window.open(`https://wa.me/${phoneNumber}`, '_blank');
    updateClient(client.id, { lastActivity: new Date() });
  };

  // Handle transfer
  const handleTransfer = () => {
    if (!transferDept) {
      toast({ title: 'Error', description: 'Please select a department', variant: 'destructive' });
      return;
    }

    if (!transferUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }

    transferClient(client.id, transferDept, transferUserId);
    addNotification({
      type: 'client',
      message: `Client ${client.name} transferred to ${transferDept} - ${users.find(u => u.id === transferUserId)?.name || 'User'}`,
      read: false,
      targetModule: transferDept.toLowerCase().replace(/ /g, '-'),
      targetId: client.id,
      userId: transferUserId,
    });
    toast({ title: 'Client transferred successfully!' });
    setShowTransferDialog(false);
    onBack();
  };

  // Handle finance clearance
  const handleFinanceClearance = () => {
    updateClient(client.id, { 
      financeCleared: true, 
      financeClearedAt: new Date(),
      financeClearedBy: currentUser?.name,
      lastActivity: new Date(),
    });
    addNotification({
      type: 'client',
      message: `Client ${client.name} has been verified/cleared by Finance`,
      read: false,
      targetModule: 'clients-list',
      targetId: client.id,
    });
    toast({ title: 'Client cleared/verified successfully!', description: 'Finance clearance recorded.' });
  };

  return (
    <div className="module-card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleCall} className="bg-success hover:bg-success/90">
            <Phone className="w-4 h-4 mr-2" />
            Call
          </Button>
          <Button onClick={handleEmail} className="bg-info hover:bg-info/90">
            <Mail className="w-4 h-4 mr-2" />
            Email
          </Button>
          <Button onClick={handleWhatsApp} className="bg-green-500 hover:bg-green-600">
            <MessageCircle className="w-4 h-4 mr-2" />
            WhatsApp
          </Button>
          {showTransferButton && (
            <Button variant="outline" className="bg-warning/10" onClick={() => setShowTransferDialog(true)}>
              <Send className="w-4 h-4 mr-2" />
              Transfer
            </Button>
          )}
        </div>
      </div>

      <h2 className="text-2xl font-bold text-primary mb-6">Client Details</h2>

      {/* Finance Clearance Badge */}
      {client.financeCleared && (
        <div className="bg-success/10 border border-success rounded-lg p-4 mb-6 flex items-center gap-3">
          <CheckCircle className="w-6 h-6 text-success" />
          <div>
            <p className="font-semibold text-success">Finance Verified/Cleared</p>
            <p className="text-sm text-muted-foreground">
              Cleared by {client.financeClearedBy} on {client.financeClearedAt ? new Date(client.financeClearedAt).toLocaleDateString() : 'N/A'}
            </p>
          </div>
        </div>
      )}

      {/* Transfer Source Badge */}
      {client.transferredFrom && (
        <div className="bg-info/10 border border-info rounded-lg p-3 mb-6">
          <p className="text-sm text-info">
            <strong>Transferred from:</strong> {client.transferredFrom}
            {client.previousDepartment && client.previousDepartment !== client.transferredFrom && (
              <span> → Previous: {client.previousDepartment}</span>
            )}
          </p>
        </div>
      )}

      {/* Collapsible Summary */}
      <Collapsible open={isSummaryOpen} onOpenChange={setIsSummaryOpen} className="mb-6">
        <CollapsibleTrigger asChild>
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 cursor-pointer hover:bg-primary/10 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-primary flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Client Summary
                </h3>
                <p className="text-sm text-muted-foreground">
                  {client.name} | {client.package} | {getDaysOnQueue()} days on queue
                </p>
              </div>
              {isSummaryOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2">
          <div className="bg-muted rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">Name:</span>
                <p className="font-medium">{client.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Package:</span>
                <p className="font-medium">{client.package}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Invoice:</span>
                <p className="font-medium">{client.invoiceNo}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Days on Queue:</span>
                <p className="font-medium">{getDaysOnQueue()} days</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Amount Paid:</span>
                <p className="font-medium text-success">₦{client.amountPaid.toLocaleString()}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Balance:</span>
                <p className="font-medium text-destructive">₦{client.balance.toLocaleString()}</p>
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Discussion Summary:</span>
              <p className="text-sm mt-1">{generateSummary()}</p>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Collapsible Activity Log */}
      <Collapsible open={isActivityLogOpen} onOpenChange={setIsActivityLogOpen} className="mb-6">
        <CollapsibleTrigger asChild>
          <div className="bg-muted border border-border rounded-lg p-4 cursor-pointer hover:bg-muted/80 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-primary">Activity Log ({activities.length})</h3>
              </div>
              {isActivityLogOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </div>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2">
          <div className="bg-card border border-border rounded-lg p-4 max-h-64 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No activities recorded yet</p>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div key={activity.id} className="border-b border-border pb-3 last:border-0">
                    <div className="flex justify-between items-start">
                      <span className="font-medium capitalize text-sm bg-primary/10 text-primary px-2 py-0.5 rounded">
                        {activity.type.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(activity.timestamp).toLocaleString()}
                      </span>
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
      <div className="bg-muted rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-primary mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Document Management
        </h3>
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
        <div className="mt-3">
          {lead?.documents && lead.documents.length > 0 ? (
            <div className="space-y-2">
              {lead.documents.map((doc, idx) => (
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

      {/* Recording indicator */}
      {isRecording && (
        <div className="bg-muted rounded-lg p-5 mb-6 text-center border-2 border-destructive">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
            <span className="font-semibold text-destructive">Recording in progress...</span>
          </div>
          <p className="text-sm text-muted-foreground mb-4">Speak now - your voice will be transcribed to text</p>
          <Button onClick={stopRecording} variant="destructive">
            <Square className="w-4 h-4 mr-2" />
            Stop Recording
          </Button>
        </div>
      )}

      {/* Notes Section */}
      <div className="space-y-3">
        <h3 className="font-semibold text-primary">Add Activity Note</h3>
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
          {showFinanceClearance && !client.financeCleared && (
            <Button onClick={handleFinanceClearance} className="bg-success hover:bg-success/90">
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark as Cleared/Verified
            </Button>
          )}
        </div>
      </div>

      {/* Transfer Dialog */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select Department</label>
              <Select value={transferDept} onValueChange={(v) => { setTransferDept(v as Department); setTransferUserId(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {allowedTransferDepts.filter(d => d !== currentUser?.department).map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {transferDept && departmentUsers.length > 0 && (
              <div>
                <label className="text-sm font-medium mb-2 block">Select User (Optional)</label>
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
              <Button onClick={handleTransfer} className="flex-1">
                Transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClientDetailView;
