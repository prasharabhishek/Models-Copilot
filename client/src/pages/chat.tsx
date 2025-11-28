import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SidebarProvider, SidebarTrigger, SidebarInset, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ChatArea } from "@/components/chat-area";
import { RightPanel, RightPanelToggle } from "@/components/right-panel";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User, Conversation, Message } from "@shared/schema";
import { Plus, SquarePen, Share2, Download, ChevronDown, Sparkles, Check, Zap } from "lucide-react";

export default function ChatPage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const conversationId = params.id;
  const { toast } = useToast();
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);

  const { data: currentUser, isLoading: isLoadingUser } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
    enabled: !!currentUser,
  });

  const currentConversation = conversations.find(
    (conv) => conv.id === conversationId
  );

  const createConversationMutation = useMutation<Conversation, Error, void>({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/conversations", {
        title: "New Conversation",
      });
      return await response.json();
    },
    onSuccess: (data: Conversation) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setLocation(`/chat/${data.id}`);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to create conversation",
        description: error.message,
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/logout", {});
    },
    onSuccess: () => {
      queryClient.clear();
      setLocation("/login");
    },
  });

  const handleNewChat = () => {
    createConversationMutation.mutate();
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleShareConversation = async () => {
    if (!conversationId) {
      toast({
        variant: "destructive",
        title: "No conversation selected",
        description: "Create or open a chat before sharing.",
      });
      return;
    }

    const origin =
      typeof window !== "undefined" && window.location ? window.location.origin : "";
    const shareUrl = `${origin}/chat/${conversationId}`;
    const title = currentConversation?.title ?? "Shared conversation";

    try {
      if (
        typeof navigator !== "undefined" &&
        "share" in navigator &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({ title, url: shareUrl });
        toast({
          title: "Share link sent",
          description: "Conversation link shared successfully.",
        });
        return;
      }

      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: "Link copied",
          description: "Conversation link copied to clipboard.",
        });
        return;
      }

      throw new Error("Sharing is not supported in this browser.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      toast({
        variant: "destructive",
        title: "Unable to share",
        description: message,
      });
    }
  };

  const handleExportConversation = async () => {
    if (!conversationId) {
      toast({
        variant: "destructive",
        title: "No conversation selected",
        description: "Create or open a chat before exporting.",
      });
      return;
    }

    try {
      const res = await apiRequest("GET", `/api/messages/${conversationId}`);
      const messages: Message[] = await res.json();

      const exportPayload = {
        id: conversationId,
        title: currentConversation?.title ?? "Conversation export",
        exportedAt: new Date().toISOString(),
        messages,
      };

      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${currentConversation?.title ?? "conversation"}-${conversationId}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export ready",
        description: "Conversation downloaded as JSON.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      toast({
        variant: "destructive",
        title: "Export failed",
        description: message,
      });
    }
  };

  useEffect(() => {
    if (!isLoadingUser && !currentUser) {
      setLocation("/login");
    }
  }, [currentUser, isLoadingUser, setLocation]);

  if (isLoadingUser) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  const sidebarStyle = {
    "--sidebar-width": "260px",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar
          currentUser={currentUser}
          onNewChat={handleNewChat}
          onLogout={handleLogout}
        />
        <SidebarInset className="flex flex-col flex-1">
          <TopBar
            isRightPanelOpen={isRightPanelOpen}
            onToggleRightPanel={() => setIsRightPanelOpen(!isRightPanelOpen)}
            onNewChat={handleNewChat}
            isCreatingConversation={createConversationMutation.isPending}
            onShareConversation={handleShareConversation}
            onExportConversation={handleExportConversation}
          />
          <ChatArea
            conversationId={conversationId}
            conversationTitle={currentConversation?.title}
          />
        </SidebarInset>
        <RightPanel
          isOpen={isRightPanelOpen}
          onToggle={() => setIsRightPanelOpen(!isRightPanelOpen)}
        />
      </div>
    </SidebarProvider>
  );
}

type TopBarProps = {
  isRightPanelOpen: boolean
  onToggleRightPanel: () => void
  onNewChat: () => void
  isCreatingConversation: boolean
  onShareConversation: () => void
  onExportConversation: () => void
}

function TopBar({
  isRightPanelOpen,
  onToggleRightPanel,
  onNewChat,
  isCreatingConversation,
  onShareConversation,
  onExportConversation,
}: TopBarProps) {
  const { state, isMobile, openMobile } = useSidebar()
  const isSidebarVisible = isMobile ? openMobile : state === "expanded"
  const modelOptions: ReadonlyArray<{
    id: "fast" | "unfast"
    label: string
    description: string
    cta?: string
  }> = [
    {
      id: "fast",
      label: "Fast",
      description: "Quicker responses with slightly less detail.",
    },
    {
      id: "unfast",
      label: "Unfast",
      description: "Highest quality answers when speed is less important.",
    },
  ]
  const [selectedModel, setSelectedModel] = useState<"fast" | "unfast">("fast")
  const activeModel = modelOptions.find((model) => model.id === selectedModel) ?? modelOptions[0]

  return (
    <div className="flex items-center justify-between  p-2">
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="flex items-center gap-2 rounded-2xl border border-border bg-background/80 px-3 py-1.5 text-sm font-semibold text-foreground shadow-sm hover:bg-background"
            >
              {activeModel.label}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64 space-y-1 rounded-2xl border border-border bg-card p-2 text-foreground shadow-xl">
            {modelOptions.map((model) => (
              <DropdownMenuItem
                key={model.id}
                className="flex items-start gap-3 rounded-2xl px-3 py-2 text-foreground focus:bg-muted focus:text-foreground"
                onSelect={() => setSelectedModel(model.id)}
              >
                <div className="mt-1">
                  {model.id === "fast" ? (
                    <Zap className="h-4 w-4 text-primary" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{model.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{model.description}</p>
                </div>
                {selectedModel === model.id && (
                  <Check className="h-4 w-4 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {!isSidebarVisible && (
          <SidebarTrigger data-testid="button-sidebar-toggle" />
        )}
        {!isSidebarVisible && (
          <Button
            size="sm"
            variant="outline"
            onClick={onNewChat}
            disabled={isCreatingConversation}
            data-testid="button-topbar-new-chat"
            className="gap-1 sm:w-8 sm:h-8 sm:p-0"
          >
            <SquarePen className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Share options"
              data-testid="button-share-menu"
            >
              <Share2 className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem
              onClick={onShareConversation}
              data-testid="menu-share-link"
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share 
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onExportConversation}
              data-testid="menu-export-json"
            >
              <Download className="mr-2 h-4 w-4" />
              Export 
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <RightPanelToggle
          onClick={onToggleRightPanel}
          isOpen={isRightPanelOpen}
        />
      </div>
    </div>
  )
}
