import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Phone, Mail, MessageSquare, Send, Trash2, Loader2, Check, CheckCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeChat } from '@/hooks/useRealtimeChat';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const MessagingModule: React.FC = () => {
  const { users, currentUser, addNotification } = useApp();
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const {
    loading,
    error,
    sendMessage,
    markAsRead,
    deleteMessage,
    deleteConversation,
    getConversationMessages,
  } = useRealtimeChat(currentUser?.id);

  // Updated messaging permissions per user requirements
  const messagingPermissions: Record<string, string[]> = {
    'Customer Care': ['Customer Care', 'Business Development Office', 'Finance', 'Admin', 'HR'],
    'Business Development Office': ['Business Development Office', 'Customer Care', 'Visa', 'Admission', 'Finance', 'Admin', 'Marketing', 'HR'],
    'Visa': ['Visa', 'Business Development Office', 'Finance', 'Admission', 'Admin', 'HR'],
    'Admission': ['Admission', 'Business Development Office', 'Finance', 'Visa', 'Admin', 'HR'],
    'Finance': ['Finance', 'Business Development Office', 'Admission', 'Admin', 'HR', 'Visa'],
    'Marketing': ['Marketing', 'Business Development Office', 'Admin', 'HR'],
    'HR': ['Customer Care', 'Business Development Office', 'Admission', 'Visa', 'Finance', 'HR', 'Marketing', 'Admin'],
    'Admin': ['Customer Care', 'Business Development Office', 'Admission', 'Visa', 'Finance', 'HR', 'Marketing', 'Admin'],
  };

  const allowedDepartments = currentUser?.department 
    ? messagingPermissions[currentUser.department] || []
    : [];

  const otherUsers = users.filter(u => 
    u.id !== currentUser?.id && 
    allowedDepartments.includes(u.department) &&
    u.status === 'active'
  );

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const conversationMessages = selectedUser ? getConversationMessages(selectedUser) : [];

  // Mark messages as read when viewing a conversation
  useEffect(() => {
    if (selectedUser && currentUser?.id) {
      markAsRead(selectedUser);
    }
  }, [selectedUser, conversationMessages.length, markAsRead, currentUser?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [conversationMessages]);

  const handleCall = (user: typeof users[0]) => {
    window.open(`tel:${user.phone}`);
    
    addNotification({
      type: 'message',
      message: `${currentUser?.name} initiated a call to you`,
      read: false,
      targetModule: 'messaging',
      userId: user.id,
    });
    
    toast({ 
      title: 'Calling', 
      description: `Initiating call to ${user.name}` 
    });
  };

  const handleEmail = (user: typeof users[0]) => {
    window.open(`mailto:${user.email}?subject=Message from ${currentUser?.name}`);
    
    addNotification({
      type: 'message',
      message: `${currentUser?.name} sent you an email`,
      read: false,
      targetModule: 'messaging',
      userId: user.id,
    });
    
    toast({ 
      title: 'Email', 
      description: `Opening email to ${user.name}` 
    });
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedUser || !currentUser) return;

    const success = await sendMessage(selectedUser, message, currentUser.name);
    
    if (success) {
      addNotification({
        type: 'message',
        message: `New message from ${currentUser.name}: "${message.substring(0, 30)}${message.length > 30 ? '...' : ''}"`,
        read: false,
        targetModule: 'messaging',
        userId: selectedUser,
      });
      setMessage('');
      toast({ title: 'Message sent' });
    } else {
      toast({ title: 'Failed to send message', variant: 'destructive' });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    const success = await deleteMessage(messageId);
    if (success) {
      toast({ title: 'Message deleted' });
    } else {
      toast({ title: 'Failed to delete message', variant: 'destructive' });
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedUser) return;
    
    const success = await deleteConversation(selectedUser);
    if (success) {
      toast({ title: 'Conversation deleted' });
    } else {
      toast({ title: 'Failed to delete conversation', variant: 'destructive' });
    }
  };

  const selectedUserData = selectedUser ? users.find(u => u.id === selectedUser) : null;

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">Team Communication</h2>

      {loading && (
        <div className="mb-4 p-3 bg-muted rounded-lg flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Connecting to messaging…</p>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
          <p className="text-sm text-destructive">{error}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Chat may be unavailable, but you can still select contacts to call or email.
          </p>
        </div>
      )}

      <div className="mb-4 p-3 bg-muted rounded-lg">
        <p className="text-sm text-muted-foreground">
          <MessageSquare className="w-4 h-4 inline mr-2" />
          You can communicate with users in: {allowedDepartments.join(', ')}
        </p>
      </div>

      <div className="flex flex-col md:flex-row border border-border rounded-lg overflow-hidden h-[600px]">
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-border overflow-y-auto">
          <div className="p-3 bg-muted border-b border-border">
            <h3 className="font-semibold text-sm">Available Contacts ({otherUsers.length})</h3>
          </div>
          {otherUsers.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No contacts available based on your department permissions
            </div>
          ) : (
            otherUsers.map((user) => (
              <div
                key={user.id}
                className={`p-4 border-b border-border cursor-pointer transition-colors ${
                  selectedUser === user.id ? 'bg-primary/10' : 'hover:bg-muted'
                }`}
                onClick={() => setSelectedUser(user.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold flex-shrink-0">
                    {user.avatar ? (
                      <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      getInitials(user.name)
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{user.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{user.department}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex-1 flex flex-col">
          {selectedUserData ? (
            <>
              <div className="p-4 border-b border-border bg-muted">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                      {selectedUserData.avatar ? (
                        <img src={selectedUserData.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        getInitials(selectedUserData.name)
                      )}
                    </div>
                    <div>
                      <div className="font-semibold">{selectedUserData.name}</div>
                      <div className="text-xs text-muted-foreground">{selectedUserData.department}</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm"
                      onClick={() => handleCall(selectedUserData)}
                      className="bg-success hover:bg-success/90"
                    >
                      <Phone className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm"
                      onClick={() => handleEmail(selectedUserData)}
                      className="bg-info hover:bg-info/90"
                    >
                      <Mail className="w-4 h-4" />
                    </Button>
                    {conversationMessages.length > 0 && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Conversation</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this entire conversation with {selectedUserData.name}? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteConversation}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
                {conversationMessages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No messages yet</p>
                      <p className="text-sm">Start a conversation with {selectedUserData.name}</p>
                    </div>
                  </div>
                ) : (
                  conversationMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.senderId === currentUser?.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg p-3 relative group ${
                          msg.senderId === currentUser?.id
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <div className="flex items-center justify-between mt-1 gap-2">
                          <p className={`text-xs ${
                            msg.senderId === currentUser?.id ? 'opacity-70' : 'text-muted-foreground'
                          }`}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          <div className="flex items-center gap-1">
                            {msg.senderId === currentUser?.id && (
                              <>
                                {msg.read ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-blue-400" />
                                ) : (
                                  <Check className="w-3 h-3 opacity-70" />
                                )}
                                <button
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="w-3 h-3 text-primary-foreground/70 hover:text-primary-foreground" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-border bg-card">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type a message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="flex-1"
                  />
                  <Button onClick={handleSendMessage} disabled={!message.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Select a contact to start messaging</p>
                <p className="text-sm mt-2">You can chat, call, or email team members</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagingModule;
