'use client'

import { useState, useEffect } from "react";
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

const AuthNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("user@example.com");
  const pathname = usePathname();
  
  // Fetch user data on component mount
  useEffect(() => {
    async function getUserProfile() {
      try {
        const response = await fetch('/api/user/profile');
        if (response.ok) {
          const data = await response.json();
          if (data) {
            const fullName = [data.first_name, data.last_name]
              .filter(Boolean)
              .join(' ');
            setUserName(fullName || 'User');
            setUserEmail(data.email || 'user@example.com');
          }
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
      }
    }
    
    getUserProfile();
  }, []);
  
  // Get user initials for avatar
  const getUserInitials = () => {
    if (userName === 'User') return 'U';
    
    return userName
      .split(' ')
      .map(name => name[0])
      .join('')
      .toUpperCase()
      .substring(0, 2); // Limit to 2 characters
  };
  
  const links = [
    { name: "Home", href: "/" },
    { name: "About", href: "/about" },
  ];

  const isActiveLink = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname === path || (pathname && pathname.startsWith(`${path}/`));
  };

  // Handle logout functionality
  const handleLogout = async () => {
    try {
      // Call logout API
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        // Redirect to login page
        window.location.href = '/login';
      } else {
        console.error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-[#E3D5CA] shadow-sm w-full z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Left side with logo and navigation */}
          <div className="flex items-center">
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center mr-6">
              <Link href="/" className="flex items-center">
                <span className="text-xl font-bold text-gray-900 tracking-tight">
                  Ngo<span className="text-[#D5BDAF]">It</span>
                </span>
              </Link>
            </div>
            
            {/* Navigation Links - now on the left */}
            <div className="hidden md:flex items-center">
              <div className="flex space-x-8">
                {links.map(link => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`px-3 py-2 text-sm font-medium rounded-md flex items-center transition-colors
                      ${isActiveLink(link.href) 
                        ? 'text-[#D5BDAF] bg-[#F5EBE0]' 
                        : 'text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]'}`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          
          {/* Right section with dashboard and user profile */}
          <div className="hidden md:flex items-center space-x-2">
            <Link
              href="/dashboard"
              className="flex items-center text-sm font-medium text-gray-700 px-2 py-2 rounded-md hover:bg-[#F5EBE0] hover:text-[#D5BDAF]"
            >
              <LayoutDashboard size={16} className="mr-1.5" />
              <span>Dashboard</span>
            </Link>
            
            {/* Profile dropdown - with portal to prevent scroll issues */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="ml-2 flex items-center hover:bg-[#F5EBE0]">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src="/placeholder-avatar.jpg" />
                    <AvatarFallback className="bg-[#E3D5CA] text-[#D5BDAF]">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown size={14} className="ml-1.5 text-gray-500" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56" sideOffset={8}>
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{userName}</p>
                    <p className="text-xs text-gray-500 truncate">{userEmail}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link href="/dashboard/settings">
                  <DropdownMenuItem className="cursor-pointer hover:bg-[#F5EBE0] hover:text-[#D5BDAF]">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer hover:bg-[#F5EBE0] hover:text-[#D5BDAF]">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-500 hover:text-[#D5BDAF] hover:bg-[#F5EBE0]"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile menu, show/hide based on state */}
      <div className={`${mobileMenuOpen ? "block" : "hidden"} md:hidden`}>
        <div className="pt-2 pb-3 space-y-1">
          {links.map(link => (
            <Link
              key={link.name}
              href={link.href}
              className={`block px-3 py-2 text-base font-medium 
                ${isActiveLink(link.href)
                  ? 'text-[#D5BDAF] bg-[#F5EBE0]'
                  : 'text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]'}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.name}
            </Link>
          ))}
          <Link
            href="/dashboard"
            className="block px-3 py-2 text-base font-medium text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="flex items-center">
              <LayoutDashboard size={18} className="mr-2" />
              <span>Dashboard</span>
            </div>
          </Link>
        </div>
        <div className="pt-4 pb-3 border-t border-[#E3D5CA]">
          <div className="px-4 py-2 flex items-center">
            <div className="flex-shrink-0">
              <Avatar>
                <AvatarImage src="/placeholder-avatar.jpg" />
                <AvatarFallback className="bg-[#E3D5CA] text-[#D5BDAF]">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="ml-3">
              <div className="text-base font-medium text-gray-800">{userName}</div>
              <div className="text-sm font-medium text-gray-500">{userEmail}</div>
            </div>
          </div>
          <div className="mt-3 space-y-1 px-2">
            <Link
              href="/dashboard/settings"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="flex items-center">
                <Settings size={18} className="mr-2" />
                <span>Settings</span>
              </div>
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]"
            >
              <div className="flex items-center">
                <LogOut size={18} className="mr-2" />
                <span>Sign out</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AuthNavbar; 