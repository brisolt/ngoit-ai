'use client'

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "./ui/button";
import { Menu, X, LogOut, LayoutDashboard, ChevronDown, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(true); // Default to logged in for demo
  
  // Mock login/logout for demo purposes
  const toggleLogin = () => {
    setIsLoggedIn(!isLoggedIn);
  };

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-sm sticky top-0 z-50">
      <div className="mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex-shrink-0 flex items-center">
              <span className="text-xl font-bold text-gray-900 tracking-tight">
                SkibidiAI<span className="text-blue-500"></span>
              </span>
            </Link>
          </div>
          
          {/* Only show these items for logged in users */}
          {isLoggedIn ? (
            <>
              {/* Desktop navigation - Right aligned */}
              <div className="hidden md:flex md:items-center md:space-x-4">
                <Link
                  href="/dashboard"
                  className={`px-4 py-2 text-sm font-medium rounded-md flex items-center transition-colors hover:bg-gray-100 ${
                    pathname?.startsWith("/dashboard") 
                      ? "text-blue-600 font-semibold" 
                      : "text-gray-700"
                  }`}
                >
                  <LayoutDashboard size={16} className="mr-2" />
                  Dashboard
                </Link>
                
                {/* Profile dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="flex items-center">
                      <Avatar className="h-8 w-8 mr-2">
                        <AvatarImage src="/placeholder-avatar.jpg" />
                        <AvatarFallback className="bg-gray-200 text-gray-700">U</AvatarFallback>
                      </Avatar>
                      <span className="mr-1">User</span>
                      <ChevronDown size={16} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <Link href="/dashboard/settings">
                      <DropdownMenuItem className="cursor-pointer">
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Settings</span>
                      </DropdownMenuItem>
                    </Link>
                    <DropdownMenuItem onClick={toggleLogin} className="cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Sign out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          ) : (
            <div className="hidden md:flex md:items-center md:space-x-4">
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/signup">
                <Button variant="default" size="sm" className="bg-blue-600 hover:bg-blue-700">Sign Up</Button>
              </Link>
            </div>
          )}
          
          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-white"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile menu, show/hide based on state */}
      <div className={`${mobileMenuOpen ? "block" : "hidden"} md:hidden`}>
        {isLoggedIn ? (
          <>
            <div className="pt-2 pb-3 space-y-1">
              <Link
                href="/dashboard"
                className={`block px-4 py-2 text-base font-medium flex items-center transition-colors ${
                  pathname?.startsWith("/dashboard") 
                    ? "bg-gray-100 text-blue-600" 
                    : "text-gray-700 hover:bg-gray-50"
                }`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <LayoutDashboard size={18} className="mr-2" />
                Dashboard
              </Link>
            </div>
            <div className="pt-4 pb-3 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center px-4">
                <div className="flex-shrink-0">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-gray-200 text-gray-700">U</AvatarFallback>
                  </Avatar>
                </div>
                <div className="ml-3">
                  <div className="text-base font-medium text-gray-800">User</div>
                  <div className="text-sm font-medium text-gray-500">user@example.com</div>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                <Link
                  href="/dashboard/settings"
                  className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 flex items-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Settings size={18} className="mr-2" />
                  Settings
                </Link>
                <button
                  onClick={() => {
                    toggleLogin();
                    setMobileMenuOpen(false);
                  }}
                  className="block w-full text-left px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 flex items-center"
                >
                  <LogOut size={18} className="mr-2" />
                  Sign out
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="pt-2 pb-3 space-y-1">
            <Link
              href="/login"
              className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="block px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
