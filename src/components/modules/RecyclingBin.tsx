import React from 'react';
import { Button } from '@/components/ui/button';
import { Trash2, RotateCcw } from 'lucide-react';

const RecyclingBin: React.FC = () => {
  const deletedItems = [
    { id: '1', type: 'Lead', name: 'Deleted Lead 1', deletedDate: new Date('2024-01-15'), deletedBy: 'Admin' },
    { id: '2', type: 'Client', name: 'Deleted Client 1', deletedDate: new Date('2024-01-18'), deletedBy: 'Admin' },
  ];

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">Recycling Bin</h2>
      <p className="text-muted-foreground mb-6">
        Items in recycling bin will be permanently deleted after 30 days.
      </p>
      
      <div className="space-y-4">
        {deletedItems.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Trash2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Recycling bin is empty</p>
          </div>
        ) : (
          deletedItems.map((item) => (
            <div key={item.id} className="bg-muted border border-border rounded-lg p-4">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-sm text-muted-foreground">
                    Type: {item.type} | Deleted: {item.deletedDate.toLocaleDateString()} | By: {item.deletedBy}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-success hover:bg-success/90">
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Restore
                  </Button>
                  <Button size="sm" variant="destructive">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Permanently
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecyclingBin;
