import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, Users, Plus, Edit, Trash2, Check, X, 
  Clock, AlertCircle, CheckCircle, Circle, UserPlus
} from "lucide-react";

interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  isActive: boolean;
  lastLogin: Date;
  permissions: string[];
}

interface AdminTask {
  id: number;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed';
  assignee?: string;
  dueDate?: Date;
  createdAt: Date;
}

const roles = [
  { id: 'super_admin', name: 'Super Admin', description: 'Full access to all features', color: 'bg-red-100 text-red-700' },
  { id: 'admin', name: 'Admin', description: 'Manage content and users', color: 'bg-purple-100 text-purple-700' },
  { id: 'manager', name: 'Manager', description: 'Content and venue management', color: 'bg-blue-100 text-blue-700' },
  { id: 'support', name: 'Support', description: 'Handle user inquiries', color: 'bg-green-100 text-green-700' },
  { id: 'finance', name: 'Finance', description: 'Payment and revenue access', color: 'bg-amber-100 text-amber-700' },
  { id: 'content_manager', name: 'Content Manager', description: 'Manage tequilas and brands', color: 'bg-cyan-100 text-cyan-700' },
];

const sampleTeam: TeamMember[] = [
  { id: 1, name: 'Alex Rivera', email: 'alex@tequilahigh.club', role: 'super_admin', isActive: true, lastLogin: new Date(), permissions: ['all'] },
  { id: 2, name: 'Sarah Chen', email: 'sarah@tequilahigh.club', role: 'admin', isActive: true, lastLogin: new Date(Date.now() - 3600000), permissions: ['users', 'content', 'analytics'] },
  { id: 3, name: 'Miguel Santos', email: 'miguel@tequilahigh.club', role: 'manager', isActive: true, lastLogin: new Date(Date.now() - 7200000), permissions: ['content', 'venues'] },
  { id: 4, name: 'Emily Watson', email: 'emily@tequilahigh.club', role: 'support', isActive: true, lastLogin: new Date(Date.now() - 86400000), permissions: ['users:view'] },
  { id: 5, name: 'David Kim', email: 'david@tequilahigh.club', role: 'finance', isActive: false, lastLogin: new Date(Date.now() - 604800000), permissions: ['payments', 'analytics'] },
];

const sampleTasks: AdminTask[] = [
  { id: 1, title: 'Review new brand submissions', description: 'Review 5 pending brand applications for approval', priority: 'high', status: 'in_progress', assignee: 'Sarah Chen', dueDate: new Date(Date.now() + 86400000), createdAt: new Date(Date.now() - 3600000) },
  { id: 2, title: 'Process venue payouts', description: 'Weekly payout processing for partner venues', priority: 'urgent', status: 'pending', assignee: 'David Kim', dueDate: new Date(), createdAt: new Date(Date.now() - 7200000) },
  { id: 3, title: 'Update privacy policy', description: 'Incorporate new GDPR requirements', priority: 'medium', status: 'pending', assignee: 'Alex Rivera', dueDate: new Date(Date.now() + 604800000), createdAt: new Date(Date.now() - 86400000) },
  { id: 4, title: 'Respond to user complaints', description: '12 pending support tickets to address', priority: 'high', status: 'in_progress', assignee: 'Emily Watson', createdAt: new Date(Date.now() - 10800000) },
  { id: 5, title: 'Add new distillery data', description: 'Import 15 new Jalisco distilleries', priority: 'low', status: 'completed', assignee: 'Miguel Santos', createdAt: new Date(Date.now() - 172800000) },
];

const getPriorityBadge = (priority: string) => {
  switch (priority) {
    case 'urgent': return <Badge className="bg-red-100 text-red-700">Urgent</Badge>;
    case 'high': return <Badge className="bg-orange-100 text-orange-700">High</Badge>;
    case 'medium': return <Badge className="bg-yellow-100 text-yellow-700">Medium</Badge>;
    case 'low': return <Badge className="bg-gray-100 text-gray-700">Low</Badge>;
    default: return <Badge variant="outline">{priority}</Badge>;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle className="w-4 h-4 text-green-600" />;
    case 'in_progress': return <Clock className="w-4 h-4 text-blue-600" />;
    case 'pending': return <Circle className="w-4 h-4 text-gray-400" />;
    default: return <AlertCircle className="w-4 h-4 text-yellow-600" />;
  }
};

export function TeamManagement() {
  const { toast } = useToast();
  const [team, setTeam] = useState<TeamMember[]>(sampleTeam);
  const [tasks, setTasks] = useState<AdminTask[]>(sampleTasks);
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [showAddTaskDialog, setShowAddTaskDialog] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', email: '', role: 'support' });
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', assignee: '' });

  const getRoleBadge = (roleId: string) => {
    const role = roles.find(r => r.id === roleId);
    return role ? <Badge className={role.color}>{role.name}</Badge> : <Badge variant="outline">{roleId}</Badge>;
  };

  const formatLastLogin = (date: Date) => {
    const diff = Date.now() - date.getTime();
    if (diff < 3600000) return 'Just now';
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  const addTeamMember = () => {
    if (!newMember.name || !newMember.email) return;
    setTeam([...team, {
      id: team.length + 1,
      ...newMember,
      isActive: true,
      lastLogin: new Date(),
      permissions: []
    }]);
    toast({ title: "Team Member Added", description: `${newMember.name} has been added to the team.` });
    setShowAddMemberDialog(false);
    setNewMember({ name: '', email: '', role: 'support' });
  };

  const addTask = () => {
    if (!newTask.title) return;
    setTasks([{
      id: tasks.length + 1,
      title: newTask.title,
      description: newTask.description,
      priority: newTask.priority as AdminTask['priority'],
      status: 'pending',
      assignee: newTask.assignee || undefined,
      createdAt: new Date()
    }, ...tasks]);
    toast({ title: "Task Created", description: `"${newTask.title}" has been added.` });
    setShowAddTaskDialog(false);
    setNewTask({ title: '', description: '', priority: 'medium', assignee: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#e05841]" />
          Team & Access Control
        </h2>
      </div>

      <Tabs defaultValue="members" className="space-y-4">
        <TabsList>
          <TabsTrigger value="members">Team Members</TabsTrigger>
          <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
          <TabsTrigger value="tasks">Team Tasks</TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Team Members</CardTitle>
                <CardDescription>Manage admin access and permissions</CardDescription>
              </div>
              <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddMemberDialog(true)}>
                <UserPlus className="w-4 h-4 mr-2" /> Add Member
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Login</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {team.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell className="text-gray-500">{member.email}</TableCell>
                      <TableCell>{getRoleBadge(member.role)}</TableCell>
                      <TableCell>
                        {member.isActive ? (
                          <Badge className="bg-green-100 text-green-700">Active</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-700">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-gray-500">{formatLastLogin(member.lastLogin)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="sm" className="text-red-600"><Trash2 className="w-4 h-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map((role) => (
              <Card key={role.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Badge className={role.color}>{role.name}</Badge>
                  </CardTitle>
                  <CardDescription>{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-500">
                    {team.filter(m => m.role === role.id).length} team member(s)
                  </p>
                  <Button variant="outline" size="sm" className="mt-3">
                    <Edit className="w-3 h-3 mr-1" /> Edit Permissions
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Team Tasks</CardTitle>
                <CardDescription>Assign and track administrative tasks</CardDescription>
              </div>
              <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={() => setShowAddTaskDialog(true)}>
                <Plus className="w-4 h-4 mr-2" /> New Task
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <div key={task.id} className="p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          {getStatusIcon(task.status)}
                          <div>
                            <h4 className="font-medium">{task.title}</h4>
                            <p className="text-sm text-gray-500">{task.description}</p>
                            <div className="flex items-center gap-2 mt-2">
                              {getPriorityBadge(task.priority)}
                              {task.assignee && (
                                <span className="text-xs text-gray-500">Assigned to: {task.assignee}</span>
                              )}
                              {task.dueDate && (
                                <span className="text-xs text-gray-500">
                                  Due: {task.dueDate.toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => {
                            setTasks(tasks.map(t => t.id === task.id ? {...t, status: 'completed'} : t));
                            toast({ title: "Task Completed", description: `"${task.title}" marked as complete.` });
                          }}>
                            <Check className="w-4 h-4 text-green-600" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={showAddMemberDialog} onOpenChange={setShowAddMemberDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
            <DialogDescription>Invite a new admin to the dashboard</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Full Name</Label>
              <Input value={newMember.name} onChange={(e) => setNewMember({...newMember, name: e.target.value})} placeholder="John Doe" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={newMember.email} onChange={(e) => setNewMember({...newMember, email: e.target.value})} placeholder="john@tequilahigh.club" />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={newMember.role} onValueChange={(v) => setNewMember({...newMember, role: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {roles.map(role => (
                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddMemberDialog(false)}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={addTeamMember}>Add Member</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddTaskDialog} onOpenChange={setShowAddTaskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Task</DialogTitle>
            <DialogDescription>Assign a task to a team member</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Task Title</Label>
              <Input value={newTask.title} onChange={(e) => setNewTask({...newTask, title: e.target.value})} placeholder="Review pending submissions" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={newTask.description} onChange={(e) => setNewTask({...newTask, description: e.target.value})} placeholder="Task details..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Priority</Label>
                <Select value={newTask.priority} onValueChange={(v) => setNewTask({...newTask, priority: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assign To</Label>
                <Select value={newTask.assignee} onValueChange={(v) => setNewTask({...newTask, assignee: v})}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {team.map(member => (
                      <SelectItem key={member.id} value={member.name}>{member.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddTaskDialog(false)}>Cancel</Button>
            <Button className="bg-[#e05841] hover:bg-[#c94a36]" onClick={addTask}>Create Task</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
