import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/hooks/use-toast';
import { LeadSource, LeadStatus } from '@/types/crm';

const CreateLead: React.FC = () => {
  const { addLead, setCurrentModule, currentUser } = useApp();
  const { toast } = useToast();
  
  // Block restricted departments
  const restrictedDepartments = ['Admission', 'Visa', 'Finance', 'HR'];
  const isRestricted = restrictedDepartments.includes(currentUser?.department || '');

  const [formData, setFormData] = useState({
    name: '',
    gender: '' as 'Male' | 'Female' | 'Other',
    package: '',
    age: '',
    country: '',
    state: '',
    phone: '',
    email: '',
    source: '' as LeadSource,
    status: '' as LeadStatus,
  });

  if (isRestricted) {
    return (
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Create New Lead</h2>
        <div className="text-center py-12 bg-destructive/10 rounded-lg border border-destructive/20">
          <p className="text-destructive font-medium">Access Restricted</p>
          <p className="text-muted-foreground mt-2">Your department ({currentUser?.department}) cannot create leads.</p>
          <p className="text-sm text-muted-foreground mt-1">Only Customer Care, BDO, and Marketing can create leads.</p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await addLead({
      name: formData.name,
      gender: formData.gender,
      package: formData.package,
      age: parseInt(formData.age),
      country: formData.country,
      state: formData.state,
      phone: formData.phone,
      email: formData.email,
      source: formData.source,
      status: formData.status,
      createdBy: currentUser?.id || 'Unknown',
      assignedTo: currentUser?.id || undefined,
    });

    toast({ title: 'Lead created successfully!' });
    setCurrentModule('leads-list');
  };

  const sources: LeadSource[] = ['Referral', 'Social Media', 'Website', 'Walk-in', 'Phone Call', 'Email', 'Webinar', 'Radio Advert', 'Other'];
  const statuses: LeadStatus[] = ['Interested', 'Ready', 'Enquiry', 'Not Interested'];

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">Create New Lead</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lead-name">Full Name</Label>
            <Input
              id="lead-name"
              placeholder="Enter lead's full name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lead-gender">Gender</Label>
            <Select
              value={formData.gender}
              onValueChange={(value) => setFormData({ ...formData, gender: value as 'Male' | 'Female' | 'Other' })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lead-package">Package</Label>
            <Input
              id="lead-package"
              placeholder="Enter package name"
              value={formData.package}
              onChange={(e) => setFormData({ ...formData, package: e.target.value })}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lead-age">Age</Label>
            <Input
              id="lead-age"
              type="number"
              placeholder="Enter age"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lead-country">Country</Label>
            <Input
              id="lead-country"
              placeholder="Enter country"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lead-state">State/Province</Label>
            <Input
              id="lead-state"
              placeholder="Enter state/province"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lead-whatsapp">WhatsApp Number</Label>
            <Input
              id="lead-whatsapp"
              type="tel"
              placeholder="Enter WhatsApp number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lead-email">Email Address</Label>
            <Input
              id="lead-email"
              type="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="lead-source">How did you get this lead?</Label>
            <Select
              value={formData.source}
              onValueChange={(value) => setFormData({ ...formData, source: value as LeadSource })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Source" />
              </SelectTrigger>
              <SelectContent>
                {sources.map((source) => (
                  <SelectItem key={source} value={source}>{source}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="lead-status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value as LeadStatus })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((status) => (
                  <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" className="w-full">
          Create Lead
        </Button>
      </form>
    </div>
  );
};

export default CreateLead;
