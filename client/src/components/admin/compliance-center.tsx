import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, FileText, Download, Trash2, Clock, CheckCircle, 
  AlertTriangle, Activity, Server, Database, HardDrive, Cpu
} from "lucide-react";

interface GdprRequest {
  id: number;
  userId: number;
  username: string;
  email: string;
  type: 'export' | 'delete' | 'rectify';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  requestedAt: Date;
  completedAt?: Date;
  notes?: string;
}

interface ScheduledReport {
  id: number;
  name: string;
  type: string;
  schedule: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  lastRun?: Date;
  nextRun: Date;
  isActive: boolean;
}

interface SystemMetric {
  name: string;
  value: number;
  unit: string;
  status: 'healthy' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
}

const sampleGdprRequests: GdprRequest[] = [
  { id: 1, userId: 1234, username: '@privacy_user', email: 'user1234@email.com', type: 'export', status: 'pending', requestedAt: new Date(Date.now() - 86400000) },
  { id: 2, userId: 5678, username: '@old_account', email: 'user5678@email.com', type: 'delete', status: 'processing', requestedAt: new Date(Date.now() - 172800000) },
  { id: 3, userId: 9012, username: '@update_me', email: 'user9012@email.com', type: 'rectify', status: 'completed', requestedAt: new Date(Date.now() - 604800000), completedAt: new Date(Date.now() - 259200000), notes: 'Email address corrected' },
];

const sampleReports: ScheduledReport[] = [
  { id: 1, name: 'Daily User Report', type: 'users', schedule: 'daily', recipients: ['admin@tequilahigh.club'], lastRun: new Date(Date.now() - 86400000), nextRun: new Date(Date.now() + 43200000), isActive: true },
  { id: 2, name: 'Weekly Revenue Summary', type: 'revenue', schedule: 'weekly', recipients: ['finance@tequilahigh.club', 'ceo@tequilahigh.club'], lastRun: new Date(Date.now() - 604800000), nextRun: new Date(Date.now() + 259200000), isActive: true },
  { id: 3, name: 'Monthly Analytics', type: 'analytics', schedule: 'monthly', recipients: ['team@tequilahigh.club'], lastRun: new Date(Date.now() - 2592000000), nextRun: new Date(Date.now() + 432000000), isActive: true },
  { id: 4, name: 'Content Performance', type: 'content', schedule: 'weekly', recipients: ['content@tequilahigh.club'], lastRun: new Date(Date.now() - 259200000), nextRun: new Date(Date.now() + 345600000), isActive: false },
];

const systemMetrics: SystemMetric[] = [
  { name: 'API Response Time', value: 142, unit: 'ms', status: 'healthy', trend: 'stable' },
  { name: 'Database CPU', value: 34, unit: '%', status: 'healthy', trend: 'down' },
  { name: 'Memory Usage', value: 67, unit: '%', status: 'warning', trend: 'up' },
  { name: 'Storage Used', value: 42, unit: '%', status: 'healthy', trend: 'up' },
  { name: 'Active Connections', value: 1247, unit: '', status: 'healthy', trend: 'up' },
  { name: 'Error Rate', value: 0.12, unit: '%', status: 'healthy', trend: 'down' },
];

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'export': return <Download className="w-4 h-4" />;
    case 'delete': return <Trash2 className="w-4 h-4" />;
    case 'rectify': return <FileText className="w-4 h-4" />;
    default: return <FileText className="w-4 h-4" />;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'pending': return <Badge className="bg-yellow-100 text-yellow-700">Pending</Badge>;
    case 'processing': return <Badge className="bg-blue-100 text-blue-700">Processing</Badge>;
    case 'completed': return <Badge className="bg-green-100 text-green-700">Completed</Badge>;
    case 'rejected': return <Badge className="bg-red-100 text-red-700">Rejected</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
};

const getMetricStatusColor = (status: string) => {
  switch (status) {
    case 'healthy': return 'text-green-600';
    case 'warning': return 'text-yellow-600';
    case 'critical': return 'text-red-600';
    default: return 'text-gray-600';
  }
};

export function ComplianceCenter() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<GdprRequest[]>(sampleGdprRequests);
  const [reports, setReports] = useState<ScheduledReport[]>(sampleReports);
  const [selectedRequest, setSelectedRequest] = useState<GdprRequest | null>(null);
  const [showProcessDialog, setShowProcessDialog] = useState(false);
  const [processNotes, setProcessNotes] = useState('');

  const processRequest = (action: 'complete' | 'reject') => {
    if (!selectedRequest) return;
    setRequests(requests.map(r => 
      r.id === selectedRequest.id 
        ? { ...r, status: action === 'complete' ? 'completed' : 'rejected', completedAt: new Date(), notes: processNotes }
        : r
    ));
    toast({ 
      title: action === 'complete' ? "Request Completed" : "Request Rejected",
      description: `GDPR ${selectedRequest.type} request has been ${action === 'complete' ? 'completed' : 'rejected'}.`
    });
    setShowProcessDialog(false);
    setSelectedRequest(null);
    setProcessNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#e05841]" />
          Compliance & Operations
        </h2>
      </div>

      <Tabs defaultValue="gdpr" className="space-y-4">
        <TabsList>
          <TabsTrigger value="gdpr">GDPR Requests</TabsTrigger>
          <TabsTrigger value="reports">Scheduled Reports</TabsTrigger>
          <TabsTrigger value="health">System Health</TabsTrigger>
        </TabsList>

        <TabsContent value="gdpr" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>GDPR Data Requests</CardTitle>
              <CardDescription>Handle user data export, deletion, and rectification requests</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getTypeIcon(request.type)}
                          <span className="capitalize">{request.type}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{request.username}</TableCell>
                      <TableCell className="text-gray-500">{request.email}</TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell className="text-gray-500">
                        {request.requestedAt.toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {request.status === 'pending' || request.status === 'processing' ? (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setSelectedRequest(request);
                              setShowProcessDialog(true);
                            }}
                          >
                            Process
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm">View</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">{requests.filter(r => r.status === 'pending').length}</div>
                  <p className="text-sm text-gray-500">Pending Requests</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{requests.filter(r => r.status === 'processing').length}</div>
                  <p className="text-sm text-gray-500">In Progress</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{requests.filter(r => r.status === 'completed').length}</div>
                  <p className="text-sm text-gray-500">Completed</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Scheduled Reports</CardTitle>
                <CardDescription>Automated report generation and delivery</CardDescription>
              </div>
              <Button className="bg-[#e05841] hover:bg-[#c94a36]">
                <FileText className="w-4 h-4 mr-2" /> New Report
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead>Recipients</TableHead>
                    <TableHead>Last Run</TableHead>
                    <TableHead>Next Run</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">{report.name}</TableCell>
                      <TableCell className="capitalize">{report.type}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{report.schedule}</Badge>
                      </TableCell>
                      <TableCell className="text-gray-500">{report.recipients.length} recipient(s)</TableCell>
                      <TableCell className="text-gray-500">
                        {report.lastRun ? report.lastRun.toLocaleDateString() : 'Never'}
                      </TableCell>
                      <TableCell className="text-gray-500">
                        {report.nextRun.toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {report.isActive ? (
                          <Badge className="bg-green-100 text-green-700">Active</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-700">Paused</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="health" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {systemMetrics.map((metric) => (
              <Card key={metric.name}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600">{metric.name}</span>
                    <Badge className={
                      metric.status === 'healthy' ? 'bg-green-100 text-green-700' :
                      metric.status === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }>
                      {metric.status}
                    </Badge>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-3xl font-bold ${getMetricStatusColor(metric.status)}`}>
                      {metric.value}
                    </span>
                    <span className="text-gray-500">{metric.unit}</span>
                  </div>
                  {metric.unit === '%' && (
                    <Progress value={metric.value} className="mt-2" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#e05841]" />
                System Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Server className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="font-medium">API Server</p>
                    <p className="text-sm text-green-600">Operational</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Database className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="font-medium">Database</p>
                    <p className="text-sm text-green-600">Operational</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <HardDrive className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="font-medium">Storage</p>
                    <p className="text-sm text-green-600">Operational</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <Cpu className="w-8 h-8 text-yellow-600" />
                  <div>
                    <p className="font-medium">Workers</p>
                    <p className="text-sm text-yellow-600">High Load</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={showProcessDialog} onOpenChange={setShowProcessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Process GDPR Request</DialogTitle>
            <DialogDescription>
              {selectedRequest && (
                <>
                  Processing {selectedRequest.type} request for {selectedRequest.username}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm font-medium mb-2">Processing Notes</p>
              <Textarea 
                value={processNotes}
                onChange={(e) => setProcessNotes(e.target.value)}
                placeholder="Add any notes about how this request was handled..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowProcessDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => processRequest('reject')}>Reject</Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={() => processRequest('complete')}>
              <CheckCircle className="w-4 h-4 mr-2" /> Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
