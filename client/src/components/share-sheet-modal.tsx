import { useState } from "react";
import { X, Copy, Link2, Plus, Share2 } from "lucide-react";
import { SiWhatsapp, SiX } from "react-icons/si";
import { motion, AnimatePresence } from "framer-motion";
import { hapticFeedback, hapticSuccess } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Input } from "@/components/ui/input";

interface ShareSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  postUrl: string;
  content: string;
  imageUrl?: string;
  onShareToStory?: () => void;
  onSave?: () => void;
  isSaved?: boolean;
}

type ConversationContact = {
  id: number;
  participantId: number;
  participantUsername: string;
  participantAvatar?: string;
};

export default function ShareSheetModal({
  isOpen,
  onClose,
  postId,
  postUrl,
  content,
  imageUrl,
  onShareToStory,
  onSave,
  isSaved = false
}: ShareSheetModalProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const handleCopyLink = async () => {
    hapticFeedback('light');
    await navigator.clipboard.writeText(postUrl);
    toast({ title: "Link copied!" });
    onClose();
  };

  const handleNativeShare = async () => {
    hapticFeedback('light');
    const shareData = {
      title: "Check out this post",
      text: content.slice(0, 100),
      url: postUrl,
    };
    
    if (navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        hapticSuccess();
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
    onClose();
  };

  const handleWhatsApp = () => {
    hapticFeedback('light');
    const text = encodeURIComponent(`${content.slice(0, 100)}... ${postUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    onClose();
  };

  const handleTwitter = () => {
    hapticFeedback('light');
    const text = encodeURIComponent(content.slice(0, 200));
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(postUrl)}`, '_blank');
    onClose();
  };

  const { data: conversations = [] } = useQuery<ConversationContact[]>({
    queryKey: ["/api/messages/conversations"],
    enabled: isOpen,
  });

  const { data: suggestedUsers = [] } = useQuery<{ id: number; username: string; displayName: string | null; profileImageUrl: string | null }[]>({
    queryKey: ["/api/feed/suggested-users"],
    enabled: isOpen && conversations.length === 0,
  });

  const handleSendToContact = async (contact: ConversationContact) => {
    hapticFeedback('light');
    try {
      await apiRequest('POST', '/api/messages/send', {
        conversationId: contact.id,
        content: `Check this out: ${postUrl}`,
        type: 'text',
      });
      hapticSuccess();
      toast({ title: `Sent to ${contact.participantUsername}` });
    } catch {
      toast({ title: "Failed to send", variant: "destructive" });
    }
    onClose();
  };

  if (!isOpen) return null;

  const contacts = conversations.map((c: any) => ({
    id: c.id,
    participantId: c.otherUser?.id || c.participantId || 0,
    participantUsername: c.otherUser?.username || c.participantUsername || 'User',
    participantAvatar: c.otherUser?.profileImageUrl || c.participantAvatar,
  }));

  const filteredContacts = searchQuery
    ? contacts.filter((c: any) => c.participantUsername.toLowerCase().includes(searchQuery.toLowerCase()))
    : contacts;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 z-50 bg-[#262626] rounded-t-3xl max-h-[70vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-gray-600 rounded-full" />
        </div>

        <div className="px-4 pb-3">
          <div className="relative">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="bg-[#3a3a3a] border-0 text-white placeholder:text-gray-400 rounded-xl h-10"
            />
          </div>
        </div>

        <div className="px-4 pb-4 overflow-x-auto scrollbar-hide">
          <div className="grid grid-cols-3 gap-4">
            {filteredContacts.length === 0 && suggestedUsers.length === 0 && (
              <p className="col-span-3 text-center text-sm text-gray-400 py-2">No recent conversations</p>
            )}
            {filteredContacts.length === 0 && suggestedUsers.length > 0 && (
              <>
                <p className="col-span-3 text-xs text-gray-400 mb-1">Suggested people</p>
                {suggestedUsers.slice(0, 6).map((user) => (
                  <motion.button
                    key={user.id}
                    onClick={() => {
                      hapticFeedback('light');
                      handleCopyLink();
                      toast({ title: `Link copied! Share with @${user.username}` });
                    }}
                    className="flex flex-col items-center gap-2"
                    whileTap={{ scale: 0.95 }}
                  >
                    <img 
                      src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} 
                      alt={user.username}
                      className="w-14 h-14 rounded-full object-cover"
                    />
                    <span className="text-xs text-white font-medium text-center line-clamp-1 max-w-[80px]">{user.username}</span>
                  </motion.button>
                ))}
              </>
            )}
            {filteredContacts.map((contact: any) => (
              <motion.button
                key={contact.id}
                onClick={() => handleSendToContact(contact)}
                className="flex flex-col items-center gap-2"
                whileTap={{ scale: 0.95 }}
              >
                <div className="relative">
                  <img 
                    src={contact.participantAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.participantUsername}`} 
                    alt={contact.participantUsername}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                </div>
                <span className="text-xs text-white font-medium text-center line-clamp-1 max-w-[80px]">{contact.participantUsername}</span>
              </motion.button>
            ))}
          </div>
        </div>

        <div className="border-t border-gray-700" />

        <div className="px-4 py-4">
          <div className="flex justify-around">
            <motion.button
              onClick={handleCopyLink}
              className="flex flex-col items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-14 h-14 bg-[#3a3a3a] rounded-full flex items-center justify-center">
                <Link2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-white">Copy link</span>
            </motion.button>

            <motion.button
              onClick={onShareToStory}
              className="flex flex-col items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-14 h-14 bg-[#3a3a3a] rounded-full flex items-center justify-center">
                <Plus className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-white">Add to story</span>
            </motion.button>

            <motion.button
              onClick={handleWhatsApp}
              className="flex flex-col items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center">
                <SiWhatsapp className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-white">WhatsApp</span>
            </motion.button>

            <motion.button
              onClick={handleNativeShare}
              className="flex flex-col items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-14 h-14 bg-[#3a3a3a] rounded-full flex items-center justify-center">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs text-white">Share to...</span>
            </motion.button>

            <motion.button
              onClick={handleTwitter}
              className="flex flex-col items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-14 h-14 bg-black rounded-full flex items-center justify-center border border-gray-600">
                <SiX className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs text-white">X</span>
            </motion.button>
          </div>
        </div>

        <div className="h-6" />
      </motion.div>
    </AnimatePresence>
  );
}
