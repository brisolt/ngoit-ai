'use client'

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "./ui/button";
import { Menu, X } from "lucide-react";

const PublicNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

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

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-[#E3D5CA] shadow-sm w-full z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Left side with logo and navigation links */}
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
                        : 'text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF] dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white'}`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          
          {/* Right section with auth buttons */}
          <div className="hidden md:flex items-center">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-sm text-gray-700 hover:text-[#D5BDAF] hover:bg-[#F5EBE0]">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button variant="default" size="sm" className="bg-[#D5BDAF] hover:bg-[#D6CCC2] text-white ml-2 text-sm">Sign up</Button>
            </Link>
          </div>
          
          {/* Mobile menu button */}
          <div className="flex items-center md:hidden ml-auto">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-[#D5BDAF] hover:bg-[#F5EBE0]"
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
                  : 'text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF] dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white'}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.name}
            </Link>
          ))}
        </div>
        <div className="pt-4 pb-3 border-t border-[#E3D5CA]">
          <div className="space-y-1">
            <Link
              href="/login"
              className="block px-3 py-2 text-base font-medium text-gray-600 hover:bg-[#EDEDE9] hover:text-[#D5BDAF]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="block px-3 py-2 text-base font-medium text-[#D5BDAF] hover:bg-[#F5EBE0]"
              onClick={() => setMobileMenuOpen(false)}
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default PublicNavbar;
