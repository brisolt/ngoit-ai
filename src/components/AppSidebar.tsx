'use client'

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTheme } from "@/components/ThemeProvider";
import {
  Home,
  BookOpen,
  FileText,
  Settings,
  LogOut,
  LayoutList,
  Search,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  MonitorSmartphone,
  Sparkles,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface SidebarItemProps {
  to: string;
  icon: React.ElementType;
  text: string;
  isActive: boolean;
  isCollapsed: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ to, icon: Icon, text, isActive, isCollapsed }) => {
  if (isCollapsed) {
    return (
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href={to} className="w-full block">
              <Button
                variant="ghost"
                className={`w-full justify-center mb-2 transition-all duration-200 h-10 w-10 p-0 rounded-xl ${isActive
                    ? "bg-gradient-to-br from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/20"
                    : "text-white/60 hover:text-white hover:bg-white/10"
                  }`}
              >
                <Icon className="h-5 w-5" />
              </Button>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={8} className="font-medium bg-black/90 border-white/10 text-white">
            {text}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Link href={to} className="w-full block group">
      <div
        className={`w-full flex items-center px-4 py-3 mb-1.5 rounded-xl transition-all duration-200 ${isActive
            ? "bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-white"
            : "text-white/60 hover:text-white hover:bg-white/5 border border-transparent"
          }`}
      >
        <Icon className={`mr-3 h-5 w-5 transition-transform duration-200 ${isActive ? "text-purple-400" : "group-hover:text-white"}`} />
        <span className="font-medium">{text}</span>
        {isActive && (
          <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />
        )}
      </div>
    </Link>
  );
};

const AppSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();
  const [tokenUsage, setTokenUsage] = useState({ used: 0, limit: 5000, balance: 0 });
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Set mounted to true when component mounts (client-side only)
  useEffect(() => {
    setMounted(true);
  }, []);

  // Read collapsed state from localStorage on component mount
  useEffect(() => {
    // Make sure we're on the client side
    if (typeof window === 'undefined') return;

    const savedState = localStorage.getItem("sidebar-collapsed");
    if (savedState) {
      setIsCollapsed(savedState === "true");
    }
  }, []);

  // Load token usage
  useEffect(() => {
    const fetchTokenUsage = async () => {
      try {
        // Fetch token usage data from API
        const response = await fetch('/api/user/profile');
        const data = await response.json();

        if (data) {
          setTokenUsage({
            used: data.tokens_used || 0,
            limit: data.tokens_limit || 5000,
            balance: data.tokens_balance || 0
          });
        }
      } catch (error) {
        console.error('Error fetching token usage:', error);
      }
    };

    fetchTokenUsage();
  }, []);

  // Calculate remaining tokens and percentage
  const remainingTokens = tokenUsage.balance || Math.max(0, tokenUsage.limit - tokenUsage.used);
  const tokenPercentage = Math.round((remainingTokens / tokenUsage.limit) * 100);

  // Save collapsed state to localStorage when it changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    localStorage.setItem("sidebar-collapsed", String(isCollapsed));

    // Add or remove the sidebar-collapsed class from the body to allow responsive layout
    const bodyClasses = document.body.classList;
    if (isCollapsed) {
      bodyClasses.add("sidebar-collapsed");
    } else {
      bodyClasses.remove("sidebar-collapsed");
    }

    // Force cleanup for any lingering tooltips when sidebar collapses state changes
    const tooltipWrappers = document.querySelectorAll('[data-radix-popper-content-wrapper]');
    tooltipWrappers.forEach(wrapper => {
      wrapper.remove();
    });

    // Force a window resize event to trigger responsive adjustments
    window.dispatchEvent(new Event('resize'));
  }, [isCollapsed]);

  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);

    // Dispatch custom event for direct communication with layout
    const event = new CustomEvent('sidebarStateChange', {
      detail: { isCollapsed: newState }
    });
    window.dispatchEvent(event);
  };

  const isActive = (path: string) => {
    // Exact match for dashboard home
    if (path === "/dashboard" && pathname === "/dashboard") {
      return true;
    }

    // For other routes, check if the pathname starts with the path
    // This ensures nested routes like "/dashboard/flashcards/edit/123" 
    // will still highlight the parent menu item
    if (path !== "/dashboard") {
      return pathname.startsWith(path);
    }

    // If we're on a subpage of dashboard but not on the exact dashboard path,
    // the dashboard item should not be highlighted
    return false;
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark');
  };

  const ThemeIcon = () => {
    if (!mounted) return null; // Don't render anything during SSR

    if (theme === 'dark') return <Sun className="h-5 w-5" />;
    if (theme === 'light') return <Moon className="h-5 w-5" />;
    return <MonitorSmartphone className="h-5 w-5" />;
  };

  const themeText = mounted ? (theme === 'dark' ? 'Light Mode' : theme === 'light' ? 'Dark Mode' : 'System') : '';

  return (
    <>
      <div className={`fixed inset-y-0 z-30 ${isCollapsed ? "w-[70px]" : "w-[260px]"} transform transition-all duration-300 ease-in-out`}>
        <div className="h-full bg-black/40 backdrop-blur-xl border-r border-white/10 flex flex-col shadow-2xl">
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            {!isCollapsed ? (
              <>
                <Link href="/" className="font-bold text-xl text-white flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold">N</span>
                  </div>
                  <span className="bg-gradient-to-r from-white via-purple-200 to-white/70 bg-clip-text text-transparent">
                    NgoIt
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleCollapse}
                  aria-label="Collapse sidebar"
                  className="text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft size={18} />
                </Button>
              </>
            ) : (
              <Link href="/" className="font-bold text-xl text-white w-full flex justify-center">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                  <span className="text-white font-bold">N</span>
                </div>
              </Link>
            )}
          </div>

          <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
            {/* Main Navigation */}
            <nav className="space-y-2">
              <SidebarItem
                to="/dashboard"
                icon={Home}
                text="Dashboard"
                isActive={isActive("/dashboard")}
                isCollapsed={isCollapsed}
              />

              <SidebarItem
                to="/dashboard/flashcards"
                icon={BookOpen}
                text="Flashcards"
                isActive={isActive("/dashboard/flashcards")}
                isCollapsed={isCollapsed}
              />

              <SidebarItem
                to="/dashboard/quizzes"
                icon={LayoutList}
                text="Quizzes"
                isActive={isActive("/dashboard/quizzes")}
                isCollapsed={isCollapsed}
              />

              <SidebarItem
                to="/dashboard/smart-notes"
                icon={FileText}
                text="Smart Notes"
                isActive={isActive("/dashboard/smart-notes")}
                isCollapsed={isCollapsed}
              />

              <SidebarItem
                to="/dashboard/summarizer"
                icon={Search}
                text="Summarizer"
                isActive={isActive("/dashboard/summarizer")}
                isCollapsed={isCollapsed}
              />
            </nav>

            {/* Divider */}
            <div className="my-6 border-t border-white/10"></div>

            {/* Token Usage */}
            {!isCollapsed ? (
              <div className="mb-6 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <p className="text-xs text-white/70 mb-2 flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-3 w-3 text-purple-400 animate-pulse" />
                  <span>AI Tokens</span>
                </p>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="relative cursor-help group">
                        <div className="bg-white/10 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-blue-500 h-full rounded-full shadow-[0_0_10px_rgba(168,85,247,0.5)] transition-all duration-500"
                            style={{ width: `${tokenPercentage}%` }}
                          ></div>
                        </div>

                        <div className="flex justify-between items-center mt-2">
                          <span className="text-xs font-medium text-white/90">
                            {remainingTokens.toLocaleString()}
                          </span>
                          <span className="text-xs text-white/50">
                            {tokenPercentage}%
                          </span>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="bg-black/90 border-white/10 text-white">
                      <div className="space-y-2">
                        <p className="text-sm font-medium">AI Token Details</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <span className="text-white/60">Limit:</span>
                          <span className="text-right">{tokenUsage.limit.toLocaleString()}</span>
                          <span className="text-white/60">Used:</span>
                          <span className="text-right">{tokenUsage.used.toLocaleString()}</span>
                        </div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            ) : (
              <div className="mb-6 px-1">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex flex-col items-center cursor-help group">
                        <div className="relative w-full bg-white/10 h-1.5 rounded-full overflow-hidden mb-2">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-blue-500 h-full rounded-full"
                            style={{ width: `${tokenPercentage}%` }}
                          ></div>
                        </div>
                        <Sparkles className="h-4 w-4 text-purple-400" />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="bg-black/90 border-white/10 text-white">
                      <p className="text-xs">Tokens: {tokenPercentage}%</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}

            {/* Settings */}
            <SidebarItem
              to="/dashboard/settings"
              icon={Settings}
              text="Settings"
              isActive={isActive("/dashboard/settings")}
              isCollapsed={isCollapsed}
            />
          </div>

          {/* Bottom section */}
          <div className="p-4 border-t border-white/10 bg-black/20">
            {/* Theme toggle removed as we force dark mode */}

            {/* Log Out */}
            {isCollapsed ? (
              <TooltipProvider delayDuration={0}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href="/api/auth/logout" className="w-full">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-full text-white/60 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <LogOut className="h-5 w-5" />
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-black/90 border-white/10 text-white">Log Out</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <Link href="/api/auth/logout" className="w-full">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-white/60 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="mr-2 h-5 w-5" />
                  <span>Log Out</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Floating toggle button when sidebar is collapsed */}
      {isCollapsed && (
        <div className="fixed left-[78px] top-6 z-40">
          <Button
            variant="secondary"
            size="icon"
            onClick={toggleCollapse}
            aria-label="Expand sidebar"
            className="h-8 w-8 rounded-full shadow-lg border border-white/10 bg-black/60 text-white hover:bg-purple-600 hover:border-purple-500 transition-all backdrop-blur-md"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      )}

      {/* Main content wrapper */}
      <div className={`${isCollapsed ? "pl-[70px]" : "pl-[260px]"} transition-all duration-300 ease-in-out`}>
        {/* Mobile backdrop */}
        <div
          className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-20 lg:hidden ${isCollapsed ? 'hidden' : 'block'}`}
          onClick={() => setIsCollapsed(true)}
        ></div>
      </div>
    </>
  );
};

export default AppSidebar;
