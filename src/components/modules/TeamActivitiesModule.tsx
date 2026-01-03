import React from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Briefcase, Clock, MessageSquare, Phone, Mail, FileText } from 'lucide-react';
import { format } from 'date-fns';

const TeamActivitiesModule: React.FC = () => {
  const { currentUser, getTeamActivities, leads, clients } = useApp();
  
  const teamData = getTeamActivities();
  
  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const totalActivities = teamData.reduce((sum, t) => sum + t.activities.length, 0);

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">
          Team Activities - {currentUser?.department}
        </h2>
        
        <p className="text-muted-foreground mb-6">
          As Team Lead, you can view all activities from your department members.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Team Members</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary flex items-center gap-2">
                <Users className="w-6 h-6" />
                {teamData.length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-warning flex items-center gap-2">
                <MessageSquare className="w-6 h-6" />
                {totalActivities}
              </div>
            </CardContent>
          </Card>
        </div>

        <h3 className="text-lg font-semibold mb-4">Team Member Performance</h3>
        
        {teamData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No team members found in your department
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {teamData.map((data) => (
              <Card key={data.user.id} className="overflow-hidden">
                <CardHeader className="bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                      {data.user.avatar ? (
                        <img src={data.user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        getInitials(data.user.name)
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-base">{data.user.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{data.user.email}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-center p-2 bg-muted rounded mb-4">
                    <div className="text-lg font-bold text-info">{data.activities.length}</div>
                    <div className="text-xs text-muted-foreground">Activities</div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium mb-2">Recent Activities</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {data.activities.slice(0, 5).map((activity: any, idx: number) => (
                        <div key={idx} className="text-sm p-2 bg-muted/50 rounded flex items-start gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(activity.timestamp), 'MMM dd, yyyy HH:mm')}
                            </p>
                            <p className="text-sm truncate">{activity.content}</p>
                          </div>
                        </div>
                      ))}
                      {data.activities.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-2">No activities recorded</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamActivitiesModule;
