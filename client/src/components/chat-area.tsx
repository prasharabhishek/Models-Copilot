import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Paperclip,
  Mic,
  Send,
  Sparkles,
  Volume2,
  Copy,
  Pencil,
  Share2,
  ThumbsUp,
  ThumbsDown,
  RefreshCcw,
  Brain,
  FileSpreadsheet
} from "lucide-react";
import type { Message } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChatAreaProps {
  conversationId?: string;
  conversationTitle?: string;
}

export function ChatArea({ conversationId, conversationTitle }: ChatAreaProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [activeThoughtMessageId, setActiveThoughtMessageId] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey: [`/api/messages/${conversationId}`],
    enabled: !!conversationId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!conversationId) throw new Error("No conversation selected");
      return await apiRequest("POST", "/api/messages", {
        conversationId,
        content,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/messages/${conversationId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setMessage("");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to send message",
        description: error.message,
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(message.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [message]);

  const handleCopyMessage = async (content: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast({
        variant: "destructive",
        title: "Copy unavailable",
        description: "Clipboard access is not supported in this environment.",
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      toast({
        title: "Copied to clipboard",
        description: "Assistant response copied successfully.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Unable to copy this response. Please try again.",
      });
    }
  };

  const handleSpeakMessage = (msgId: string, content: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast({
        variant: "destructive",
        title: "Speech unavailable",
        description: "Your browser does not support text to speech.",
      });
      return;
    }

    const synth = window.speechSynthesis;
    if (speakingMessageId === msgId) {
      synth.cancel();
      setSpeakingMessageId(null);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.onend = () => setSpeakingMessageId(null);
    synth.speak(utterance);
    setSpeakingMessageId(msgId);
  };

  const handleShare = async (content: string) => {
    if (typeof navigator !== "undefined" && "share" in navigator && typeof navigator.share === "function") {
      try {
        await navigator.share({ text: content });
        return;
      } catch {
        // fallthrough to clipboard fallback
      }
    }

    await handleCopyMessage(content);
  };

  const handleReaction = (type: "up" | "down") => {
    toast({
      title: type === "up" ? "Thanks for the feedback!" : "We'll improve next time",
      description: type === "up"
        ? "Glad the response was helpful."
        : "Your feedback helps us refine the agent.",
    });
  };

  const handleRegenerate = () => {
    toast({
      title: "Regeneration queued",
      description: "Please resend or refine your prompt to get a fresh answer.",
    });
  };

  type MessageWithThought = Message & { thought?: string | null };

  const getThoughtForMessage = (msg: MessageWithThought) => {
    if (msg.thought) return msg.thought;
    const trimmed = msg.content.replace(/\s+/g, " ").slice(0, 160);
    return `The agent considered multiple approaches before responding: “${trimmed}${msg.content.length > 160 ? "..." : ""}”`;
  };

  const renderThoughtSection = (msg: MessageWithThought) => (
    <div className="pb-2 text-white/80">
      <button
        type="button"
        onClick={() =>
          setActiveThoughtMessageId((prev) => (prev === msg.id ? null : msg.id))
        }
        className={`flex w-fit items-center gap-1 rounded-full px-3 py-1 text-xs border border-white/10 hover:border-primary transition ${activeThoughtMessageId === msg.id ? "text-primary border-primary" : ""}`}
        aria-label="Toggle thought"
        data-testid={`action-thought-${msg.id}`}
      >
        <Brain className="h-3.5 w-3.5" />
        Thought
      </button>
      {activeThoughtMessageId === msg.id && (
        <div className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-white/80" data-testid={`thought-panel-${msg.id}`}>
          {getThoughtForMessage(msg)}
        </div>
      )}
    </div>
  );

  const renderAssistantActions = (msg: MessageWithThought) => (
    <>
      <div className="flex flex-wrap items-center gap-1 pt-2 text-white/70">
        <button
          type="button"
          onClick={() => handleSpeakMessage(msg.id, msg.content)}
          className={`rounded-full p-2 hover:bg-white/10 transition ${speakingMessageId === msg.id ? "text-primary" : ""}`}
          aria-label="Play response"
          data-testid={`action-speak-${msg.id}`}
        >
          <Volume2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleCopyMessage(msg.content)}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Copy response"
          data-testid={`action-copy-${msg.id}`}
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => toast({ title: "Edit coming soon", description: "You'll be able to edit prompts shortly." })}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Edit response"
          data-testid={`action-edit-${msg.id}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleShare(msg.content)}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Share response"
          data-testid={`action-share-${msg.id}`}
        >
          <Share2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleReaction("up")}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Thumbs up"
          data-testid={`action-like-${msg.id}`}
        >
          <ThumbsUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleReaction("down")}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Thumbs down"
          data-testid={`action-dislike-${msg.id}`}
        >
          <ThumbsDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleRegenerate}
          className="rounded-full p-2 hover:bg-white/10 transition"
          aria-label="Regenerate response"
          data-testid={`action-refresh-${msg.id}`}
        >
          <RefreshCcw className="h-4 w-4" />
        </button>
      </div>
    </>
  );

  const renderUserActions = (msg: Message) => (
    <div className="flex flex-wrap items-center justify-end gap-1 pt-2 text-white/70">
      <button
        type="button"
        onClick={() => handleSpeakMessage(msg.id, msg.content)}
        className={`rounded-full p-2 hover:bg-white/10 transition ${speakingMessageId === msg.id ? "text-primary" : ""}`}
        aria-label="Play response"
        data-testid={`user-action-speak-${msg.id}`}
      >
        <Volume2 className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => handleCopyMessage(msg.content)}
        className="rounded-full p-2 hover:bg-white/10 transition"
        aria-label="Copy response"
        data-testid={`user-action-copy-${msg.id}`}
      >
        <Copy className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => toast({ title: "Edit coming soon", description: "You'll be able to edit prompts shortly." })}
        className="rounded-full p-2 hover:bg-white/10 transition"
        aria-label="Edit response"
        data-testid={`user-action-edit-${msg.id}`}
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => handleShare(msg.content)}
        className="rounded-full p-2 hover:bg-white/10 transition"
        aria-label="Share response"
        data-testid={`user-action-share-${msg.id}`}
      >
        <Share2 className="h-4 w-4" />
      </button>
    </div>
  );

  const renderComposer = (formClassName = "") => (
    <form onSubmit={handleSubmit} className={`max-w-3xl mx-auto ${formClassName}`}>
      <div className="border border-border text-foreground rounded-full px-3 py-1.5 bg-background shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/30"
              aria-label="Add attachment"
              data-testid="button-attach-shortcut"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/30"
              aria-label="Insert spreadsheet"
              data-testid="button-spreadsheet-shortcut"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
          </div>
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything"
            className="flex-1 min-h-[40px] resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-0 text-foreground placeholder:text-muted-foreground"
            rows={1}
            data-testid="input-message"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/30"
            data-testid="button-voice-shortcut"
          >
            <Mic className="h-4 w-4" />
          </Button>
          <Button
            type="submit"
            size="icon"
            className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90"
            disabled={!message.trim() || sendMessageMutation.isPending}
            data-testid="button-send"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        



      </div>
    </form>
  )

  if (!conversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-4">
          <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-3xl font-semibold text-foreground">
            Gridlines Agent - experimental
          </h2>

        </div>
        <div className="mt-8 w-full max-w-2xl">
          {renderComposer("w-full")}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* <div className="border-b border-border p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {conversationTitle || "Gridlines Agent - experimental"}
            </h2>
          </div>
        </div>
      </div> */}

      <ScrollArea
        ref={scrollAreaRef}
        className="flex-1 min-h-0 max-h-[calc(100vh-150px)]"
      >
        <div className="max-w-3xl mx-auto space-y-6 p-4">
          {isLoading ? (
            <>
              <div className="flex gap-3">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <div className="flex-1 space-y-2 flex flex-col items-end">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="w-8 h-8 rounded-full" />
              </div>
            </>
          ) : messages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="max-w-md space-y-4">
                <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-3xl font-semibold text-foreground">
                  Gridlines Agent - experimental
                </h2>

              </div>
              <div className="mt-8 w-full max-w-2xl">
                {renderComposer("w-full")}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
                data-testid={`message-${msg.id}`}
              >
                {msg.role === "assistant" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">
                      AI
                    </AvatarFallback>
                  </Avatar>
                )}
                <div className="flex flex-col justify-center max-w-[80%]">
                  {msg.role === "assistant" && renderThoughtSection(msg as MessageWithThought)}
                  <div
                    className={`px-2 ${msg.role === "user"
                      ? "text-black dark:text-white bg-gray-200 dark:bg-gray-800 p-2 rounded-lg"
                      : "text-black dark:text-white"
                      }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                  </div>
                  {msg.role === "assistant"
                    ? renderAssistantActions(msg as MessageWithThought)
                    : renderUserActions(msg)}
                </div>
                {msg.role === "user" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                      U
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))
          )}
          {sendMessageMutation.isPending && (
            <div className="flex gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/10 text-primary text-sm">
                  AI
                </AvatarFallback>
              </Avatar>
              <div className="px-4 py-3 rounded-lg bg-card border border-card-border">
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse delay-75" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse delay-150" />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {messages.length > 0 && (
        <div >
          {renderComposer()}
        </div>
      )}

    </div>
  );
}
