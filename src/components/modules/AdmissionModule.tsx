import React, { useState, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, Upload, Phone, Mail, Send, Mic, Square, MessageCircle, Eye, FileText, Clock, User, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Client, Department, Activity } from '@/types/crm';

const AdmissionModule: React.FC = () => {
  const { clients, updateClient, transferClient, currentUser, leads, users, addNotification, updateLead } = useApp();
  const { toast } = useToast();
  const [selectedStage, setSelectedStage] = useState<number | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [expandedSummary, setExpandedSummary] = useState<string | null>(null);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferClientId, setTransferClientId] = useState('');
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  const [note, setNote] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Filter clients for admission department - only show clients assigned to this user
  const admissionClients = clients.filter(c => 
    c.currentDepartment === 'Admission' && c.assignedTo === currentUser?.id
  );

  const stage1Clients = admissionClients.filter(c => c.admissionStage === 1 || !c.admissionStage);
  const stage2Clients = admissionClients.filter(c => c.admissionStage === 2);
  const stage3Clients = admissionClients.filter(c => c.admissionStage === 3);

  const stages = [
    { id: 1, title: 'Stage 1 - Initial Processing', count: stage1Clients.length, description: 'Document verification & initial assessment', color: 'border-success' },
    { id: 2, title: 'Stage 2 - School Application', count: stage2Clients.length, description: 'Application to schools', color: 'border-info' },
    { id: 3, title: 'Stage 3 - Final Processing', count: stage3Clients.length, description: 'Confirmation & offer letter', color: 'border-warning' },
  ];

  const getClientsForStage = (stage: number) => {
    if (stage === 1) return admissionClients.filter(c => c.admissionStage === 1 || !c.admissionStage);
    return admissionClients.filter(c => c.admissionStage === stage);
  };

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

  const departmentUsers = users.filter(u => u.department === transferDept && u.status === 'active');

  const handleUpdateStage = (clientId: string, newStage: number) => {
    updateClient(clientId, { admissionStage: newStage, lastActivity: new Date() });
    toast({ title: 'Stage updated', description: `Client moved to Stage ${newStage}` });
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

    if (transferDept === 'Visa') {
      updateClient(transferClientId, { visaStage: 1 });
    }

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

  // Handle add note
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

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Admission Processing</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {stages.map((stage) => (
            <div 
              key={stage.id}
              className={`stage-card ${stage.color} cursor-pointer hover:shadow-lg transition-shadow`}
              onClick={() => { setSelectedStage(stage.id); setSelectedClient(null); }}
            >
              <h3 className="font-semibold mb-2">{stage.title}</h3>
              <div className="text-3xl font-bold text-primary mb-2">{stage.count}</div>
              <p className="text-sm text-muted-foreground">{stage.description}</p>
              <Button className="mt-4 w-full" variant="outline">View Clients</Button>
            </div>
          ))}
        </div>

        {selectedStage && !selectedClient && (
          <div className="border border-border rounded-lg p-5">
            <h3 className="font-semibold text-primary mb-4">Stage {selectedStage} Clients</h3>
            <div className="space-y-4">
              {getClientsForStage(selectedStage).map((client) => (
                <div key={client.id} className="border border-border rounded-lg overflow-hidden">
                  <Collapsible open={expandedSummary === client.id} onOpenChange={() => setExpandedSummary(expandedSummary === client.id ? null : client.id)}>
                    <CollapsibleTrigger asChild>
                      <div className="bg-muted p-4 cursor-pointer hover:bg-muted/80 transition-colors">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-semibold">{client.name}</div>
                            <div className="text-sm text-muted-foreground">{client.package}</div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {getDaysOnQueue(client.assignedAt)} days on queue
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
                          <div className="flex items-center gap-2">
                            <span className="status-badge bg-info/20 text-info">Stage {selectedStage}</span>
                            {expandedSummary === client.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                          </div>
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="p-4 border-t border-border bg-card">
                        <div className="mb-4">
                          <h4 className="font-medium text-sm text-muted-foreground mb-1">Summary</h4>
                          <p className="text-sm">{getClientSummary(client)}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div>
                            <Label>Email</Label>
                            <p className="text-sm">{client.email}</p>
                          </div>
                          <div>
                            <Label>Phone</Label>
                            <p className="text-sm">{client.phone}</p>
                          </div>
                        </div>

                        {/* Document Upload for this stage */}
                        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                          <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                            <Upload className="w-4 h-4" />
                            Upload Documents (Stage {selectedStage})
                          </h4>
                          <input
                            type="file"
                            multiple
                            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                            onChange={(e) => handleFileUpload(e, client)}
                          />
                          <div className="mt-2 text-xs text-muted-foreground">
                            {getLead(client)?.documents?.length || 0} document(s) attached
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => setSelectedClient(client)}>
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleEmail(client.email)}>
                            <Mail className="w-4 h-4 mr-2" />
                            Email
                          </Button>
                          <Button size="sm" className="bg-green-500 hover:bg-green-600" onClick={() => handleWhatsApp(client.phone)}>
                            <MessageCircle className="w-4 h-4 mr-2" />
                            WhatsApp
                          </Button>
                          {selectedStage < 3 && (
                            <Button size="sm" onClick={() => handleUpdateStage(client.id, selectedStage + 1)}>
                              Move to Stage {selectedStage + 1}
                            </Button>
                          )}
                          <Button size="sm" className="bg-warning hover:bg-warning/90" onClick={() => openTransferDialog(client.id)}>
                            <Send className="w-4 h-4 mr-2" />
                            Transfer
                          </Button>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              ))}
              {getClientsForStage(selectedStage).length === 0 && (
                <p className="text-muted-foreground text-center py-4">No clients at this stage</p>
              )}
            </div>
          </div>
        )}

        {/* Client Detail View */}
        {selectedClient && (
          <div className="border border-border rounded-lg p-5">
            <Button variant="outline" onClick={() => setSelectedClient(null)} className="mb-4">
              ← Back to Stage List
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
              <input ref={fileInputRef} type="file" className="hidden" multiple onChange={(e) => handleFileUpload(e, selectedClient)} />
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
                <Button onClick={() => handleAddNote(selectedClient)}>Add Note</Button>
                <Button 
                  onClick={isRecording ? stopRecording : startRecording} 
                  className={isRecording ? "bg-destructive" : "bg-purple-600 hover:bg-purple-700"}
                >
                  {isRecording ? <Square className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                  {isRecording ? 'Stop' : 'Voice Note'}
                </Button>
                <Button onClick={() => handleEmail(selectedClient.email)} className="bg-info hover:bg-info/90">
                  <Mail className="w-4 h-4 mr-2" />
                  Email
                </Button>
                <Button onClick={() => handleWhatsApp(selectedClient.phone)} className="bg-green-500 hover:bg-green-600">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </Button>
                <Button onClick={() => openTransferDialog(selectedClient.id)} className="bg-warning hover:bg-warning/90">
                  <Send className="w-4 h-4 mr-2" />
                  Transfer
                </Button>
              </div>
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
                  <SelectItem value="Visa">Visa</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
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

export default AdmissionModule;
