import { useRef } from "react";
import { Users, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import type { RecipientUser } from "./types";

interface RecipientSearchProps {
  selectedRecipient: RecipientUser | null;
  recipientSearch: string;
  showRecipientResults: boolean;
  userSearchResults: RecipientUser[];
  onRecipientSearchChange: (value: string) => void;
  onClearRecipient: () => void;
  onSelectRecipient: (user: RecipientUser) => void;
  onFocus: () => void;
  inputRef: React.RefObject<HTMLInputElement>;
}

export default function RecipientSearch({
  selectedRecipient,
  recipientSearch,
  showRecipientResults,
  userSearchResults,
  onRecipientSearchChange,
  onClearRecipient,
  onSelectRecipient,
  onFocus,
  inputRef,
}: RecipientSearchProps) {
  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        <Users className="w-4 h-4 inline mr-1" />
        Who's getting this?
      </label>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <Input
          ref={inputRef}
          placeholder="Search by username or name..."
          value={selectedRecipient ? `@${selectedRecipient.username}` : recipientSearch}
          onChange={(e) => onRecipientSearchChange(e.target.value)}
          onFocus={onFocus}
          className="text-base py-5 pl-10"
        />
        {selectedRecipient && (
          <button
            onClick={onClearRecipient}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center"
          >
            <X className="w-3 h-3 text-gray-600" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {showRecipientResults && !selectedRecipient && userSearchResults.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto"
          >
            {userSearchResults.map((user) => (
              <button
                key={user.id}
                onClick={() => onSelectRecipient(user)}
                className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors min-h-[44px]"
              >
                <div className="w-8 h-8 rounded-full bg-[#e05841]/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {user.profileImage ? (
                    <img loading="lazy" src={user.profileImage} alt={user.username} className="w-full h-full object-cover rounded-full" />
                  ) : (
                    <Users className="w-4 h-4 text-[#e05841]" />
                  )}
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-900">@{user.username}</p>
                  {user.firstName && (
                    <p className="text-xs text-gray-500">{user.firstName}</p>
                  )}
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
