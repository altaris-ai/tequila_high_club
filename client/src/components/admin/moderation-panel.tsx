import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Shield,
  AlertTriangle,
  Flag,
  Ban,
  Check,
  X,
  Eye,
  Clock,
  User,
  MessageSquare,
  Image as ImageIcon,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

interface ModerationPanelProps {
  darkMode: boolean;
}

interface ModerationStats {
  pendingReports: number;
  pendingQueue: number;
  totalViolations: number;
  activeBans: number;
  recentReports: any[];
}

interface ContentReport {
  id: number;
  reporterId: number;
  contentType: string;
  contentId: number;
  reportedUserId: number | null;
  reason: string;
  description: string | null;
  status: string;
  priority: string;
  createdAt: string;
}

export function ModerationPanel({ darkMode }: ModerationPanelProps) {
  const [activeTab, setActiveTab] = useState("queue");
  const [selectedReport, setSelectedReport] = useState<ContentReport | null>(null);
  const [resolution, setResolution] = useState("");
  const [notes, setNotes] = useState("");
  const [issueWarning, setIssueWarning] = useState(false);
  const [issueBan, setIssueBan] = useState(false);
  const [banDuration, setBanDuration] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<ModerationStats>({
    queryKey: ["/api/moderation/admin/stats"],
  });

  const { data: reports, isLoading: reportsLoading, refetch: refetchReports } = useQuery<ContentReport[]>({
    queryKey: ["/api/moderation/admin/reports"],
  });

  const resolveMutation = useMutation({
    mutationFn: async (reportId: number) => {
      return apiRequest("PATCH", `/api/moderation/admin/reports/${reportId}/resolve`, {
        resolution,
        notes,
        issueWarning,
        issueBan,
        banDuration: banDuration ? parseInt(banDuration) : null,
      });
    },
    onSuccess: () => {
      toast({
        title: "Report resolved",
        description: "The report has been processed successfully.",
      });
      setSelectedReport(null);
      setResolution("");
      setNotes("");
      setIssueWarning(false);
      setIssueBan(false);
      setBanDuration("");
      refetchStats();
      refetchReports();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to resolve report",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-500 text-white";
      case "high":
        return "bg-orange-500 text-white";
      case "normal":
        return "bg-blue-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getReasonLabel = (reason: string) => {
    const labels: Record<string, string> = {
      illegal: "Illegal Content",
      csam: "Child Safety",
      violence: "Violence/Threats",
      hate_speech: "Hate Speech",
      harassment: "Harassment",
      spam: "Spam",
      misinformation: "Misinformation",
      nudity: "Nudity",
      other: "Other",
    };
    return labels[reason] || reason;
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "post":
        return <ImageIcon className="w-4 h-4" />;
      case "comment":
        return <MessageSquare className="w-4 h-4" />;
      case "user":
        return <User className="w-4 h-4" />;
      default:
        return <Flag className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <Card className={darkMode ? "bg-gray-800 border-gray-700" : ""}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Flag className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${darkMode ? "text-white" : ""}`}>
                  {stats?.pendingReports || 0}
                </p>
                <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                  Pending Reports
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={darkMode ? "bg-gray-800 border-gray-700" : ""}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${darkMode ? "text-white" : ""}`}>
                  {stats?.pendingQueue || 0}
                </p>
                <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                  In Review Queue
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={darkMode ? "bg-gray-800 border-gray-700" : ""}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${darkMode ? "text-white" : ""}`}>
                  {stats?.totalViolations || 0}
                </p>
                <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                  Total Violations
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={darkMode ? "bg-gray-800 border-gray-700" : ""}>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Ban className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className={`text-2xl font-bold ${darkMode ? "text-white" : ""}`}>
                  {stats?.activeBans || 0}
                </p>
                <p className={`text-sm ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                  Active Bans
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className={darkMode ? "bg-gray-800 border-gray-700" : ""}>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className={darkMode ? "text-white" : ""}>Moderation Queue</CardTitle>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => { refetchStats(); refetchReports(); }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="queue">
                Pending ({stats?.pendingReports || 0})
              </TabsTrigger>
              <TabsTrigger value="resolved">Resolved</TabsTrigger>
              <TabsTrigger value="auto-flagged">Auto-Flagged</TabsTrigger>
            </TabsList>

            <TabsContent value="queue">
              {reportsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-2 border-[#e05841] border-t-transparent rounded-full mx-auto" />
                </div>
              ) : reports && reports.length > 0 ? (
                <div className="space-y-3">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className={`p-4 rounded-lg border cursor-pointer hover:border-[#e05841] transition-colors ${
                        darkMode
                          ? "bg-gray-700 border-gray-600"
                          : "bg-white border-gray-200"
                      }`}
                      onClick={() => setSelectedReport(report)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${darkMode ? "bg-gray-600" : "bg-gray-100"}`}>
                            {getContentTypeIcon(report.contentType)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`font-medium ${darkMode ? "text-white" : ""}`}>
                                {report.contentType.charAt(0).toUpperCase() + report.contentType.slice(1)} Report
                              </span>
                              <Badge className={getPriorityColor(report.priority)}>
                                {report.priority.toUpperCase()}
                              </Badge>
                            </div>
                            <p className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
                              Reason: {getReasonLabel(report.reason)}
                            </p>
                            {report.description && (
                              <p className={`text-sm mt-1 line-clamp-2 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                                "{report.description}"
                              </p>
                            )}
                            <p className={`text-xs mt-2 ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
                              Reported {new Date(report.createdAt).toLocaleDateString()} • Content ID: {report.contentId}
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="shrink-0">
                          <Eye className="w-4 h-4 mr-1" />
                          Review
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`text-center py-12 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                  <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium">No pending reports</p>
                  <p className="text-sm">The community is behaving well!</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="resolved">
              <div className={`text-center py-12 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                <Check className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">Resolved reports will appear here</p>
              </div>
            </TabsContent>

            <TabsContent value="auto-flagged">
              <div className={`text-center py-12 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">AI-flagged content will appear here</p>
                <p className="text-sm">Content detected by automated moderation</p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="w-5 h-5 text-[#e05841]" />
              Review Report #{selectedReport?.id}
            </DialogTitle>
            <DialogDescription>
              Take action on this reported content
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Content Type</p>
                  <p className="font-medium">{selectedReport.contentType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Priority</p>
                  <Badge className={getPriorityColor(selectedReport.priority)}>
                    {selectedReport.priority.toUpperCase()}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Reason</p>
                  <p className="font-medium">{getReasonLabel(selectedReport.reason)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Reported User ID</p>
                  <p className="font-medium">{selectedReport.reportedUserId || "N/A"}</p>
                </div>
              </div>

              {selectedReport.description && (
                <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
                  <p className="text-sm text-gray-500 mb-2">Reporter's Description</p>
                  <p className="text-gray-700 dark:text-gray-300">{selectedReport.description}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-2 block">Resolution</label>
                <Select value={resolution} onValueChange={setResolution}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select resolution" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no_violation">No Violation Found</SelectItem>
                    <SelectItem value="removed">Content Removed</SelectItem>
                    <SelectItem value="warning_issued">Warning Issued</SelectItem>
                    <SelectItem value="user_banned">User Banned</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Notes</label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any internal notes about this decision..."
                  rows={3}
                />
              </div>

              {(resolution === "removed" || resolution === "warning_issued") && (
                <div className="space-y-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Issue Warning</p>
                      <p className="text-sm text-gray-500">Add a strike to the user's account</p>
                    </div>
                    <Switch checked={issueWarning} onCheckedChange={setIssueWarning} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Ban User</p>
                      <p className="text-sm text-gray-500">Temporarily or permanently ban the user</p>
                    </div>
                    <Switch checked={issueBan} onCheckedChange={setIssueBan} />
                  </div>

                  {issueBan && (
                    <Select value={banDuration} onValueChange={setBanDuration}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select ban duration" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Day</SelectItem>
                        <SelectItem value="7">7 Days</SelectItem>
                        <SelectItem value="30">30 Days</SelectItem>
                        <SelectItem value="">Permanent</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={() => setSelectedReport(null)}>
                  Cancel
                </Button>
                <Button
                  className="bg-[#e05841] hover:bg-[#c94a35]"
                  onClick={() => selectedReport && resolveMutation.mutate(selectedReport.id)}
                  disabled={!resolution || resolveMutation.isPending}
                >
                  {resolveMutation.isPending ? "Processing..." : "Resolve Report"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
