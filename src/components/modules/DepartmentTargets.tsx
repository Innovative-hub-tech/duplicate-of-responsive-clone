import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Target, Plus, TrendingUp } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Department } from '@/types/crm';

const DepartmentTargets: React.FC = () => {
  const { departmentTargets, updateDepartmentTarget } = useApp();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    department: '' as Department | '',
    targetType: '',
    targetValue: '',
    period: 'Monthly',
  });

  const departments: Department[] = [
    'Marketing',
    'Business Development Office',
    'Admission',
    'Customer Care',
    'Visa',
  ];

  const targetTypes = [
    'Leads Generated',
    'Conversions',
    'Revenue',
    'Client Satisfaction',
    'Response Time',
  ];

  const handleSubmit = () => {
    if (!formData.department || !formData.targetType || !formData.targetValue) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    updateDepartmentTarget({
      department: formData.department as Department,
      targetType: formData.targetType,
      targetValue: parseFloat(formData.targetValue),
      period: formData.period,
    });

    toast({ title: 'Success', description: 'Target set successfully' });
    setShowDialog(false);
    setFormData({ department: '', targetType: '', targetValue: '', period: 'Monthly' });
  };

  return (
    <div className="module-card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Target className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-bold text-primary">Department Targets</h2>
        </div>
        <Button onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Set New Target
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => {
          const deptTargets = departmentTargets.filter(t => t.department === dept);
          
          return (
            <div key={dept} className="border border-border rounded-lg p-4">
              <h3 className="font-semibold text-primary mb-4">{dept}</h3>
              
              {deptTargets.length === 0 ? (
                <p className="text-sm text-muted-foreground">No targets set</p>
              ) : (
                <div className="space-y-4">
                  {deptTargets.map((target, idx) => {
                    const percentage = Math.min((target.currentValue / target.targetValue) * 100, 100);
                    
                    return (
                      <div key={idx}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{target.targetType}</span>
                          <span className="font-medium">
                            {target.currentValue} / {target.targetValue}
                          </span>
                        </div>
                        <Progress value={percentage} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">
                          {target.period} • {percentage.toFixed(0)}% achieved
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Department Target</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Department *</label>
              <Select
                value={formData.department}
                onValueChange={(v) => setFormData({ ...formData, department: v as Department })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Target Type *</label>
              <Select
                value={formData.targetType}
                onValueChange={(v) => setFormData({ ...formData, targetType: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select target type" />
                </SelectTrigger>
                <SelectContent>
                  {targetTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Target Value *</label>
              <Input
                type="number"
                placeholder="Enter target value"
                value={formData.targetValue}
                onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Period</label>
              <Select
                value={formData.period}
                onValueChange={(v) => setFormData({ ...formData, period: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Weekly">Weekly</SelectItem>
                  <SelectItem value="Monthly">Monthly</SelectItem>
                  <SelectItem value="Quarterly">Quarterly</SelectItem>
                  <SelectItem value="Yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="flex-1">
                Set Target
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DepartmentTargets;
