import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Flag, Shield, AlertTriangle, X } from "lucide-react";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contentType: "post" | "comment" | "story" | "message" | "user";
  contentId: number;
  contentPreview?: string;
}

const REPORT_REASONS = [
  { value: "spam", label: "Spam", description: "Commercial spam or promotional content" },
  { value: "harassment", label: "Harassment", description: "Bullying or targeted harassment" },
  { value: "hate_speech", label: "Hate Speech", description: "Hateful content against protected groups" },
  { value: "violence", label: "Violence", description: "Threats or graphic violence" },
  { value: "nudity", label: "Nudity/Sexual Content", description: "Inappropriate sexual content" },
  { value: "misinformation", label: "Misinformation", description: "False or misleading information" },
  { value: "illegal", label: "Illegal Activity", description: "Content promoting illegal activities" },
  { value: "csam", label: "Child Safety", description: "Content exploiting or endangering minors" },
  { value: "other", label: "Other", description: "Other violations not listed above" },
];

export function ReportDialog({ 
  open, 
  onOpenChange, 
  contentType, 
  contentId,
  contentPreview 
}: ReportDialogProps) {
  const [reason, setReason] = useState<string>("");
  const [description, setDescription] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const reportMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/moderation/report", {
        method: "POST",
        body: JSON.stringify({
          contentType,
          contentId,
          reason,
          description: description.trim() || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast({
        title: "Report submitted",
        description: "We'll review this within 24 hours. Thank you for helping keep our community safe.",
      });
      onOpenChange(false);
      setReason("");
      setDescription("");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to submit report",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!reason) {
      toast({
        title: "Please select a reason",
        variant: "destructive",
      });
      return;
    }
    reportMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="w-5 h-5 text-[#e05841]" />
            Report Content
          </DialogTitle>
          <DialogDescription>
            Help us understand what's wrong with this {contentType}.
          </DialogDescription>
        </DialogHeader>

        {contentPreview && (
          <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
            "{contentPreview}"
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Why are you reporting this?
            </label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    <div>
                      <div className="font-medium">{r.label}</div>
                      <div className="text-xs text-gray-500">{r.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Additional details (optional)
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide any additional context that might help us review this report..."
              rows={3}
              maxLength={1000}
            />
            <p className="text-xs text-gray-500 mt-1">{description.length}/1000</p>
          </div>

          {reason === "csam" && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-700 dark:text-red-400">
                <strong>Important:</strong> Reports involving child safety are our highest priority and will be reviewed immediately. If appropriate, we may report to law enforcement.
              </div>
            </div>
          )}

          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#e05841] flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Your report is anonymous. The person you're reporting won't know who reported them.
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-[#e05841] hover:bg-[#c94a35]"
            onClick={handleSubmit}
            disabled={!reason || reportMutation.isPending}
          >
            {reportMutation.isPending ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
