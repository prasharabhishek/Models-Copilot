import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { 
  LayoutGrid, 
  FileText, 
  Table2, 
  Paperclip, 
  Bookmark, 
  PanelRightClose,
  PanelRightOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Filter,
  Upload,
  ArrowUpDown,
  FolderOpen
} from "lucide-react";
import { cn } from "@/lib/utils";

interface RightPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

function PromptsContent() {
  const [autoSend, setAutoSend] = useState(false);
  const [filterText, setFilterText] = useState("");

  return (
    <div className="flex flex-col">
      <div className="p-3 space-y-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Filter prompts by name"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="pl-8 h-8 bg-background/50 border-border"
              data-testid="input-filter-prompts"
            />
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Auto-send Prompts</span>
          <Switch 
            checked={autoSend} 
            onCheckedChange={setAutoSend}
            data-testid="switch-auto-send-prompts"
          />
        </div>

        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
          data-testid="button-create-prompt"
        >
          <Plus className="h-4 w-4" />
          Create Prompt
        </Button>
      </div>

      <div className="py-6 flex items-center justify-center text-muted-foreground text-sm">
        Nothing found
      </div>

      <div className="p-3 border-t border-border flex items-center justify-between">
        <Button 
          variant="outline" 
          size="sm"
          className="text-sm"
          data-testid="button-manage-prompts"
        >
          Manage
        </Button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="text-muted-foreground" data-testid="button-prompts-prev">
            Prev
          </Button>
          <Button variant="ghost" size="sm" className="text-muted-foreground" data-testid="button-prompts-next">
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function SpreadsheetContent() {
  const [filterText, setFilterText] = useState("");

  return (
    <div className="flex flex-col">
      <div className="p-3">
        <Input
          placeholder="Filter files..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="h-8 bg-background/50 border-border"
          data-testid="input-filter-spreadsheet"
        />
      </div>

      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <span>Name</span>
            <ArrowUpDown className="h-3 w-3" />
          </div>
          <div className="flex items-center gap-1">
            <span>Date</span>
            <ArrowUpDown className="h-3 w-3" />
          </div>
        </div>
      </div>

      <div className="py-6 flex items-center justify-center text-muted-foreground text-sm">
        No results.
      </div>

      <div className="p-3 border-t border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="text-sm gap-1"
            data-testid="button-manage-spreadsheet"
          >
            <FolderOpen className="h-4 w-4" />
            Manage
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="text-sm gap-1"
            data-testid="button-upload-spreadsheet"
          >
            <Upload className="h-4 w-4" />
            Upload
          </Button>
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Button variant="ghost" size="icon" className="h-6 w-6" data-testid="button-spreadsheet-prev">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span>1 / 0</span>
          <Button variant="ghost" size="icon" className="h-6 w-6" data-testid="button-spreadsheet-next">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function AttachFilesContent() {
  const [filterText, setFilterText] = useState("");

  return (
    <div className="flex flex-col">
      <div className="p-3">
        <Input
          placeholder="Filter files..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="h-8 bg-background/50 border-border"
          data-testid="input-filter-files"
        />
      </div>

      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <span>Name</span>
            <ArrowUpDown className="h-3 w-3" />
          </div>
          <div className="flex items-center gap-1">
            <span>Date</span>
            <ArrowUpDown className="h-3 w-3" />
          </div>
        </div>
      </div>

      <div className="py-6 flex items-center justify-center text-muted-foreground text-sm">
        No results.
      </div>

      <div className="p-3 border-t border-border flex items-center justify-between">
        <Button 
          variant="outline" 
          size="sm"
          className="text-sm gap-1"
          data-testid="button-manage-files"
        >
          <FolderOpen className="h-4 w-4" />
          Manage Files
        </Button>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Button variant="ghost" size="sm" data-testid="button-files-prev">
            Prev
          </Button>
          <span>1 / 0</span>
          <Button variant="ghost" size="sm" data-testid="button-files-next">
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function BookmarksContent() {
  const [filterText, setFilterText] = useState("");

  return (
    <div className="flex flex-col">
      <div className="p-3">
        <Input
          placeholder="Filter bookmarks..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="h-8 bg-background/50 border-border"
          data-testid="input-filter-bookmarks"
        />
      </div>

      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center text-sm text-muted-foreground">
          <span className="flex-1">Title</span>
          <span className="w-16 text-center">Count</span>
          <span className="w-16 text-right">Actions</span>
        </div>
      </div>

      <div className="py-4 px-3 flex items-center justify-center">
        <p className="text-muted-foreground text-sm text-center">
          It seems like you have no bookmarks yet. Click on a chat and add a new one
        </p>
      </div>

      <div className="p-3 border-t border-border flex items-center justify-between">
        <Button 
          variant="outline" 
          size="sm"
          className="text-sm gap-1"
          data-testid="button-new-bookmark"
        >
          <Bookmark className="h-4 w-4" />
          New Bookmark
        </Button>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Button variant="ghost" size="sm" data-testid="button-bookmarks-prev">
            Prev
          </Button>
          <span>1 / 0</span>
          <Button variant="ghost" size="sm" data-testid="button-bookmarks-next">
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function AgentBuilderContent() {
  const [selectedAgent] = useState("Gridlines Agent - experimental");

  return (
    <div className="flex flex-col">
      <div className="p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">{selectedAgent}</span>
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-primary" />
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="flex-1 justify-start gap-2 text-muted-foreground hover:text-foreground"
            data-testid="button-create-agent"
          >
            <Plus className="h-4 w-4" />
            Create New Agent
          </Button>
          <Button 
            size="sm" 
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
            data-testid="button-select-agent"
          >
            Select
          </Button>
        </div>
      </div>

      <div className="p-3 border-t border-border">
        <h3 className="text-base font-medium text-primary mb-1">Agent Not Available</h3>
        <p className="text-sm text-muted-foreground">
          You don't have access to edit this agent.
        </p>
      </div>
    </div>
  );
}

export function RightPanel({ isOpen, onToggle }: RightPanelProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>(["agent-builder"]);

  const menuItems = [
    { id: "agent-builder", icon: LayoutGrid, label: "Agent Builder" },
    { id: "prompts", icon: FileText, label: "Prompts" },
    { id: "bookmarks", icon: Bookmark, label: "Bookmarks" },
  ];

  return (
    <div
      className={cn(
        "relative flex-shrink-0 border-l border-border bg-card/50 h-full overflow-hidden transition-all duration-300 ease-in-out",
        isOpen ? "w-80" : "w-16"
      )}
    >
      <div
        className={cn(
          "absolute inset-0 flex flex-col h-full transition-all duration-300 ease-in-out",
          isOpen ? "opacity-100 translate-x-0" : "pointer-events-none opacity-0 translate-x-4"
        )}
      >
        <div className="flex-1 overflow-y-auto">
        <Accordion 
          type="multiple" 
          value={expandedSections} 
          onValueChange={setExpandedSections}
          className="w-full"
        >
          <AccordionItem value="agent-builder" className="border-b border-border">
            <AccordionTrigger 
              className="px-4 py-3 hover:bg-accent/30 hover:no-underline"
              data-testid="accordion-agent-builder"
            >
              <div className="flex items-center gap-3">
                <LayoutGrid className="h-5 w-5" />
                <span>Agent Builder</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              <AgentBuilderContent />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="prompts" className="border-b border-border">
            <AccordionTrigger 
              className="px-4 py-3 hover:bg-accent/30 hover:no-underline"
              data-testid="accordion-prompts"
            >
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5" />
                <span>Prompts</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              <PromptsContent />
            </AccordionContent>
          </AccordionItem>

          {/* <AccordionItem value="spreadsheet" className="border-b border-border">
            <AccordionTrigger 
              className="px-4 py-3 hover:bg-accent/30 hover:no-underline"
              data-testid="accordion-spreadsheet"
            >
              <div className="flex items-center gap-3">
                <Table2 className="h-5 w-5" />
                <span>Select Spreadsheet</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              <SpreadsheetContent />
            </AccordionContent>
          </AccordionItem> */}

          {/* <AccordionItem value="files" className="border-b border-border">
            <AccordionTrigger 
              className="px-4 py-3 hover:bg-accent/30 hover:no-underline"
              data-testid="accordion-files"
            >
              <div className="flex items-center gap-3">
                <Paperclip className="h-5 w-5" />
                <span>Attach Files</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              <AttachFilesContent />
            </AccordionContent>
          </AccordionItem> */}

          <AccordionItem value="bookmarks" className="border-b border-border">
            <AccordionTrigger 
              className="px-4 py-3 hover:bg-accent/30 hover:no-underline"
              data-testid="accordion-bookmarks"
            >
              <div className="flex items-center gap-3">
                <Bookmark className="h-5 w-5" />
                <span>Bookmarks</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-0">
              <BookmarksContent />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
        <div className="flex-shrink-0 border-t border-border">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground hover:bg-accent/50 rounded-none px-4 py-3"
            onClick={onToggle}
            data-testid="button-hide-panel"
          >
            <PanelRightClose className="h-5 w-5" />
            <span>Hide Panel</span>
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center py-4 px-2 gap-4 transition-all duration-300 ease-in-out",
          isOpen ? "pointer-events-none opacity-0 -translate-x-4" : "opacity-100 translate-x-0"
        )}
      >
        {menuItems.map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className={cn(
              "text-muted-foreground hover:text-foreground",
              expandedSections.includes(item.id) && "bg-accent/50 text-foreground"
            )}
            data-testid={`button-${item.label.toLowerCase().replace(/\s+/g, '-')}-icon`}
          >
            <item.icon className="h-5 w-5" />
          </Button>
        ))}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="text-muted-foreground hover:text-foreground"
          data-testid="button-expand-panel"
        >
          <PanelRightOpen className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}

export function RightPanelToggle({ onClick, isOpen }: { onClick: () => void; isOpen: boolean }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      className="text-muted-foreground hover:text-foreground"
      data-testid="button-toggle-right-panel"
    >
      {isOpen ? (
        <ChevronRight className="h-5 w-5" />
      ) : (
        <ChevronLeft className="h-5 w-5" />
      )}
    </Button>
  );
}
