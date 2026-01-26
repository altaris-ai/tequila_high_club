import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, 
  DropdownMenuTrigger, DropdownMenuSeparator 
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogFooter, DialogDescription 
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  ChevronDown, Trash2, Download, Mail, ArrowUp, 
  ArrowDown, Ban, Check, Tag, Users
} from "lucide-react";

interface BulkActionsProps {
  selectedCount: number;
  entityType: 'users' | 'tequilas' | 'brands' | 'venues' | 'events';
  onAction: (action: string) => void;
  onClearSelection: () => void;
}

export function BulkActions({ selectedCount, entityType, onAction, onClearSelection }: BulkActionsProps) {
  const { toast } = useToast();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  if (selectedCount === 0) return null;

  const handleAction = (action: string, requiresConfirm = false) => {
    if (requiresConfirm) {
      setPendingAction(action);
      setShowConfirmDialog(true);
    } else {
      executeAction(action);
    }
  };

  const executeAction = (action: string) => {
    onAction(action);
    toast({
      title: "Bulk Action Completed",
      description: `${action} applied to ${selectedCount} ${entityType}`,
    });
    setShowConfirmDialog(false);
    setPendingAction(null);
  };

  const getActionsForEntity = () => {
    switch (entityType) {
      case 'users':
        return [
          { id: 'export', label: 'Export Selected', icon: Download },
          { id: 'email', label: 'Send Email', icon: Mail },
          { id: 'upgrade', label: 'Upgrade Tier', icon: ArrowUp },
          { id: 'downgrade', label: 'Downgrade Tier', icon: ArrowDown },
          { id: 'suspend', label: 'Suspend', icon: Ban, danger: true, confirm: true },
          { id: 'delete', label: 'Delete', icon: Trash2, danger: true, confirm: true },
        ];
      case 'tequilas':
      case 'brands':
        return [
          { id: 'export', label: 'Export Selected', icon: Download },
          { id: 'feature', label: 'Mark as Featured', icon: Tag },
          { id: 'unfeature', label: 'Remove Featured', icon: Tag },
          { id: 'delete', label: 'Delete', icon: Trash2, danger: true, confirm: true },
        ];
      case 'venues':
        return [
          { id: 'export', label: 'Export Selected', icon: Download },
          { id: 'activate', label: 'Activate', icon: Check },
          { id: 'deactivate', label: 'Deactivate', icon: Ban },
          { id: 'feature', label: 'Mark as Featured', icon: Tag },
          { id: 'delete', label: 'Delete', icon: Trash2, danger: true, confirm: true },
        ];
      case 'events':
        return [
          { id: 'export', label: 'Export Selected', icon: Download },
          { id: 'publish', label: 'Publish', icon: Check },
          { id: 'unpublish', label: 'Unpublish', icon: Ban },
          { id: 'delete', label: 'Delete', icon: Trash2, danger: true, confirm: true },
        ];
      default:
        return [
          { id: 'export', label: 'Export Selected', icon: Download },
          { id: 'delete', label: 'Delete', icon: Trash2, danger: true, confirm: true },
        ];
    }
  };

  const actions = getActionsForEntity();

  return (
    <>
      <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <Badge className="bg-[#e05841]">
          <Users className="w-3 h-3 mr-1" />
          {selectedCount} selected
        </Badge>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              Bulk Actions <ChevronDown className="w-4 h-4 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            {actions.map((action, index) => (
              <div key={action.id}>
                {action.danger && index > 0 && <DropdownMenuSeparator />}
                <DropdownMenuItem 
                  className={action.danger ? 'text-red-600 focus:text-red-600' : ''}
                  onClick={() => handleAction(action.id, action.confirm)}
                >
                  <action.icon className="w-4 h-4 mr-2" />
                  {action.label}
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="sm" onClick={onClearSelection}>
          Clear Selection
        </Button>
      </div>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Bulk Action</DialogTitle>
            <DialogDescription>
              Are you sure you want to {pendingAction} {selectedCount} {entityType}? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => pendingAction && executeAction(pendingAction)}
            >
              Confirm {pendingAction}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SelectAllCheckbox({ 
  isAllSelected, 
  isPartiallySelected,
  onToggle 
}: { 
  isAllSelected: boolean; 
  isPartiallySelected: boolean;
  onToggle: () => void;
}) {
  return (
    <div 
      className={`w-5 h-5 border-2 rounded cursor-pointer flex items-center justify-center transition-colors ${
        isAllSelected 
          ? 'bg-[#e05841] border-[#e05841]' 
          : isPartiallySelected 
            ? 'bg-[#e05841]/50 border-[#e05841]'
            : 'border-gray-300 hover:border-[#e05841]'
      }`}
      onClick={onToggle}
    >
      {(isAllSelected || isPartiallySelected) && (
        <Check className="w-3 h-3 text-white" />
      )}
    </div>
  );
}

export function RowCheckbox({ 
  isSelected, 
  onToggle 
}: { 
  isSelected: boolean; 
  onToggle: () => void;
}) {
  return (
    <div 
      className={`w-5 h-5 border-2 rounded cursor-pointer flex items-center justify-center transition-colors ${
        isSelected 
          ? 'bg-[#e05841] border-[#e05841]' 
          : 'border-gray-300 hover:border-[#e05841]'
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {isSelected && (
        <Check className="w-3 h-3 text-white" />
      )}
    </div>
  );
}
