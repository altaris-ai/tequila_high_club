import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { 
  Users, LayoutDashboard, Wine, Building2, CreditCard, Settings, 
  Search, TrendingUp, Megaphone, Calendar, Factory, FileText,
  Shield, Bell, BarChart3, Download, Target
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (section: string) => void;
  onAction: (action: string) => void;
}

export function CommandPalette({ open, onOpenChange, onNavigate, onAction }: CommandPaletteProps) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const handleNavigate = (section: string) => {
    onNavigate(section);
    onOpenChange(false);
  };

  const handleAction = (action: string) => {
    onAction(action);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 max-w-xl overflow-hidden">
        <Command className="rounded-lg border-0">
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Command.Input 
              placeholder="Type a command or search..." 
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <Command.List className="max-h-[300px] overflow-y-auto p-1">
            <Command.Empty className="py-6 text-center text-sm text-gray-500">No results found.</Command.Empty>
            
            <Command.Group heading="Navigation" className="px-2 py-1.5 text-xs font-medium text-gray-500">
              <Command.Item onSelect={() => handleNavigate("overview")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <LayoutDashboard className="h-4 w-4" />
                <span>Overview Dashboard</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("users")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Users className="h-4 w-4" />
                <span>User Management</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("analytics")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <TrendingUp className="h-4 w-4" />
                <span>Analytics</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("payments")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <CreditCard className="h-4 w-4" />
                <span>Payments</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("brands")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Wine className="h-4 w-4" />
                <span>Brands</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("venues")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Building2 className="h-4 w-4" />
                <span>Venues</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("events")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Calendar className="h-4 w-4" />
                <span>Events</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("team")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Shield className="h-4 w-4" />
                <span>Team & Roles</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("intelligence")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Target className="h-4 w-4" />
                <span>Business Intelligence</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("compliance")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <FileText className="h-4 w-4" />
                <span>Compliance & GDPR</span>
              </Command.Item>
              <Command.Item onSelect={() => handleNavigate("settings")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </Command.Item>
            </Command.Group>

            <div className="h-px bg-gray-200 my-1" />

            <Command.Group heading="Quick Actions" className="px-2 py-1.5 text-xs font-medium text-gray-500">
              <Command.Item onSelect={() => handleAction("export-users")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Download className="h-4 w-4" />
                <span>Export All Users</span>
              </Command.Item>
              <Command.Item onSelect={() => handleAction("export-analytics")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <BarChart3 className="h-4 w-4" />
                <span>Generate Analytics Report</span>
              </Command.Item>
              <Command.Item onSelect={() => handleAction("refresh-data")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <TrendingUp className="h-4 w-4" />
                <span>Refresh All Data</span>
              </Command.Item>
              <Command.Item onSelect={() => handleAction("notifications")} className="flex items-center gap-2 px-2 py-2 text-sm rounded-md cursor-pointer hover:bg-gray-100 data-[selected=true]:bg-gray-100">
                <Bell className="h-4 w-4" />
                <span>View Notifications</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
