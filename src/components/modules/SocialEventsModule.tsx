import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, Plus, ArrowLeft, Users, Globe, Building } from 'lucide-react';
import { SocialEvent } from '@/types/crm';

const SocialEventsModule: React.FC = () => {
  const { socialEvents, addSocialEvent, currentUser } = useApp();
  const { toast } = useToast();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<SocialEvent | null>(null);
  const [formData, setFormData] = useState({
    eventName: '',
    dateToObserve: '',
    significance: '',
    organizationVision: '',
    whoCelebrates: '' as 'all_staff_admin' | 'all_staff' | 'public_and_staff' | '',
    howCelebrated: '',
  });

  const handleCreate = () => {
    if (!formData.eventName || !formData.dateToObserve || !formData.significance || !formData.organizationVision || !formData.whoCelebrates || !formData.howCelebrated) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    addSocialEvent({
      eventName: formData.eventName,
      dateToObserve: new Date(formData.dateToObserve),
      significance: formData.significance,
      organizationVision: formData.organizationVision,
      whoCelebrates: formData.whoCelebrates as 'all_staff_admin' | 'all_staff' | 'public_and_staff',
      howCelebrated: formData.howCelebrated,
      createdBy: currentUser?.name || 'Unknown',
    });

    toast({ title: 'Success', description: 'Social event created successfully' });
    setFormData({ eventName: '', dateToObserve: '', significance: '', organizationVision: '', whoCelebrates: '', howCelebrated: '' });
    setShowCreateDialog(false);
  };

  const getCelebratesLabel = (value: string) => {
    switch (value) {
      case 'all_staff_admin': return 'All Staff and Admin';
      case 'all_staff': return 'All Staff Alone';
      case 'public_and_staff': return 'General Public and Staff';
      default: return value;
    }
  };

  const getCelebratesIcon = (value: string) => {
    switch (value) {
      case 'all_staff_admin': return <Building className="w-4 h-4" />;
      case 'all_staff': return <Users className="w-4 h-4" />;
      case 'public_and_staff': return <Globe className="w-4 h-4" />;
      default: return null;
    }
  };

  if (selectedEvent) {
    return (
      <div className="module-card">
        <Button variant="ghost" onClick={() => setSelectedEvent(null)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Events
        </Button>
        
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <h2 className="text-2xl font-bold text-primary mb-6">{selectedEvent.eventName}</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="info-card">
              <label className="text-sm font-semibold text-primary block mb-1">Date to Observe</label>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                {new Date(selectedEvent.dateToObserve).toLocaleDateString('en-US', { 
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                })}
              </div>
            </div>
            
            <div className="info-card">
              <label className="text-sm font-semibold text-primary block mb-1">Who Celebrates</label>
              <div className="flex items-center gap-2">
                {getCelebratesIcon(selectedEvent.whoCelebrates)}
                {getCelebratesLabel(selectedEvent.whoCelebrates)}
              </div>
            </div>
            
            <div className="info-card col-span-full">
              <label className="text-sm font-semibold text-primary block mb-1">Significance</label>
              <p className="text-foreground">{selectedEvent.significance}</p>
            </div>
            
            <div className="info-card col-span-full">
              <label className="text-sm font-semibold text-primary block mb-1">How it Binds with Organization Vision</label>
              <p className="text-foreground">{selectedEvent.organizationVision}</p>
            </div>
            
            <div className="info-card col-span-full">
              <label className="text-sm font-semibold text-primary block mb-1">How it is to be Celebrated</label>
              <p className="text-foreground">{selectedEvent.howCelebrated}</p>
            </div>
            
            <div className="info-card">
              <label className="text-sm font-semibold text-primary block mb-1">Created By</label>
              <div>{selectedEvent.createdBy}</div>
            </div>
            
            <div className="info-card">
              <label className="text-sm font-semibold text-primary block mb-1">Created On</label>
              <div>{new Date(selectedEvent.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="module-card">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-primary">Social Events</h2>
        <Button onClick={() => setShowCreateDialog(true)} className="bg-success hover:bg-success/90">
          <Plus className="w-4 h-4 mr-2" />
          Create Social Event
        </Button>
      </div>

      {socialEvents.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No social events created yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {socialEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => setSelectedEvent(event)}
              className="bg-card rounded-lg p-4 shadow-sm border border-border hover:shadow-md transition-all cursor-pointer"
            >
              <h3 className="font-semibold text-primary mb-2">{event.eventName}</h3>
              <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date(event.dateToObserve).toLocaleDateString()}
              </div>
              <div className="text-sm mb-2 flex items-center gap-2">
                {getCelebratesIcon(event.whoCelebrates)}
                <span>{getCelebratesLabel(event.whoCelebrates)}</span>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{event.significance}</p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Social Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Event Name</Label>
              <Input
                value={formData.eventName}
                onChange={(e) => setFormData({ ...formData, eventName: e.target.value })}
                placeholder="Enter event name"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Date to be Observed</Label>
              <Input
                type="date"
                value={formData.dateToObserve}
                onChange={(e) => setFormData({ ...formData, dateToObserve: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Significance</Label>
              <Textarea
                value={formData.significance}
                onChange={(e) => setFormData({ ...formData, significance: e.target.value })}
                placeholder="Describe the significance of this event"
                className="mt-1"
                rows={3}
              />
            </div>
            <div>
              <Label>How it Binds with Organization Vision & World</Label>
              <Textarea
                value={formData.organizationVision}
                onChange={(e) => setFormData({ ...formData, organizationVision: e.target.value })}
                placeholder="Describe how this event aligns with organization's vision"
                className="mt-1"
                rows={3}
              />
            </div>
            <div>
              <Label>Who is to Celebrate</Label>
              <Select value={formData.whoCelebrates} onValueChange={(v) => setFormData({ ...formData, whoCelebrates: v as any })}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select who celebrates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_staff_admin">All Staff and Admin</SelectItem>
                  <SelectItem value="all_staff">All Staff Alone</SelectItem>
                  <SelectItem value="public_and_staff">General Public and Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>How it is to be Celebrated</Label>
              <Textarea
                value={formData.howCelebrated}
                onChange={(e) => setFormData({ ...formData, howCelebrated: e.target.value })}
                placeholder="e.g., Through social media, games, physically, etc."
                className="mt-1"
                rows={3}
              />
            </div>
            <Button onClick={handleCreate} className="w-full">
              Create Event
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SocialEventsModule;
