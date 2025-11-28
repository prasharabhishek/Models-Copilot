import { useState, type MouseEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Archive,
  Bookmark,
  ChevronDown,
  Copy,
  FileSpreadsheet,
  FolderOpen,
  HelpCircle,
  LogOut,
  MoreVertical,
  MessageSquare,
  Plus,
  Search,
  Settings,
  SquarePen,
  Share2,
  Trash2,
} from "lucide-react";
import type { Conversation } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import React from "react";
import { useToast } from "@/hooks/use-toast";

interface AppSidebarProps {
  currentUser?: { email: string; name?: string | null };
  onNewChat: () => void;
  onLogout: () => void;
}

export function AppSidebar({ currentUser, onNewChat, onLogout }: AppSidebarProps) {
  const [location, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const deleteConversationMutation = useMutation<void, Error, string>({
    mutationFn: async (conversationId) => {
      await apiRequest("DELETE", `/api/conversations/${conversationId}`);
    },
    onSuccess: (_data, conversationId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      if (location === `/chat/${conversationId}`) {
        setLocation("/chat");
      }
    },
  });

  const handleDeleteConversation = (
    event: Event,
    conversationId: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    deleteConversationMutation.mutate(conversationId);
  };

  const handleShareConversation = async (conversation: Conversation) => {
    const origin =
      typeof window !== "undefined" && window.location ? window.location.origin : "";
    const shareUrl = `${origin}/chat/${conversation.id}`;

    try {
      if (
        typeof navigator !== "undefined" &&
        "share" in navigator &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({ title: conversation.title, url: shareUrl });
        toast({ title: "Conversation shared" });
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
      const description =
        error instanceof Error ? error.message : "Unable to share this conversation.";
      toast({
        variant: "destructive",
        title: "Share failed",
        description,
      });
    }
  };

  const handleMenuAction = (action: "rename" | "duplicate" | "archive") => {
    const labels: Record<typeof action, string> = {
      rename: "Rename",
      duplicate: "Duplicate",
      archive: "Archive",
    };

    toast({
      title: `${labels[action]} coming soon`,
      description: `You'll be able to ${labels[action].toLowerCase()} conversations shortly.`,
    });
  };

  const renderConversationItem = (conversation: Conversation) => {
    const isActive = location === `/chat/${conversation.id}`;
    const isDeleting =
      deleteConversationMutation.variables === conversation.id &&
      deleteConversationMutation.isPending;

    return (
      <SidebarMenuItem
        key={conversation.id}
        className="flex items-center gap-1"
      >
        <SidebarMenuButton
          asChild
          isActive={isActive}
          data-testid={`conversation-${conversation.id}`}
          className="flex-1"
        >
          <Link href={`/chat/${conversation.id}`}>
            <MessageSquare className="h-4 w-4" />
            <span className="truncate">{conversation.title}</span>
          </Link>
        </SidebarMenuButton>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Conversation menu"
              data-testid={`conversation-menu-${conversation.id}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44"
            onClick={(event) => event.stopPropagation()}
          >
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleShareConversation(conversation);
              }}
              data-testid={`conversation-share-${conversation.id}`}
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleMenuAction("rename");
              }}
              data-testid={`conversation-rename-${conversation.id}`}
            >
              <SquarePen className="mr-2 h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleMenuAction("duplicate");
              }}
              data-testid={`conversation-duplicate-${conversation.id}`}
            >
              <Copy className="mr-2 h-4 w-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                handleMenuAction("archive");
              }}
              data-testid={`conversation-archive-${conversation.id}`}
            >
              <Archive className="mr-2 h-4 w-4" />
              Archive
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={(event) => {
                event.preventDefault();
                handleDeleteConversation(event, conversation.id);
              }}
              data-testid={`conversation-delete-${conversation.id}`}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  };

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const recentConversations = filteredConversations.filter(
    (conv) => new Date(conv.createdAt) > sevenDaysAgo
  );

  const olderConversations = filteredConversations.filter(
    (conv) =>
      new Date(conv.createdAt) <= sevenDaysAgo &&
      new Date(conv.createdAt) > thirtyDaysAgo
  );

  const getUserInitials = (email: string, name?: string) => {
    if (name) {
      const names = name.split(" ");
      return names.length > 1
        ? `${names[0][0]}${names[1][0]}`.toUpperCase()
        : name.slice(0, 2).toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <SidebarTrigger data-testid="button-sidebar-toggle" />
          <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            data-testid="button-bookmarks"
          >
            <Bookmark className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            data-testid="button-new-note"
            onClick={onNewChat}
            aria-label="Start a new chat"
          >
            <SquarePen className="h-5 w-5" />
          </Button>
          </div>
        </div>

        {/* <Button
          onClick={onNewChat}
          className="w-full justify-start gap-2"
          data-testid="button-new-chat"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button> */}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search messages"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-card border-input"
            data-testid="input-search"
          />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {recentConversations.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs text-muted-foreground">
              Previous 7 days
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentConversations.map(renderConversationItem)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {olderConversations.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs text-muted-foreground">
              Previous 30 days
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {olderConversations.map(renderConversationItem)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 h-auto p-3"
              data-testid="button-user-menu"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {currentUser ? getUserInitials(currentUser.email, currentUser.name ?? undefined) : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium truncate">
                  {currentUser?.name || "User"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {currentUser?.email || "user@example.com"}
                </p>
              </div>
              {/* <ChevronDown className="h-4 w-4 text-muted-foreground" /> */}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" >
            <DropdownMenuItem data-testid="menu-spreadsheets">
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              My Spreadsheets
            </DropdownMenuItem>
            <DropdownMenuItem data-testid="menu-files">
              <FolderOpen className="h-4 w-4 mr-2" />
              My Files
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-help">
              <HelpCircle className="h-4 w-4 mr-2" />
              Help & FAQ
            </DropdownMenuItem>
            <DropdownMenuItem data-testid="menu-settings">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onLogout}
              className="text-destructive focus:text-destructive"
              data-testid="menu-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* <div className="text-center pt-2">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <span className="text-primary">🌱</span>
            Powered by Gridlines Agent
          </p>
        </div> */}
      </SidebarFooter>
    </Sidebar>
  );
}
