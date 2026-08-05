'use client'

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Menu, X, ChevronRight, LogOut, LayoutDashboard, ChevronDown, Settings } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface LandingNavbarProps {
  isAuthenticated?: boolean;
}

const LandingNavbar: React.FC<LandingNavbarProps> = ({ isAuthenticated = false }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userName, setUserName] = useState("User")
  const [userEmail, setUserEmail] = useState("user@example.com")
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
    
    // Fetch user data if authenticated
    if (isAuthenticated) {
      getUserProfile()
    }
  }, [isAuthenticated])

  const getUserProfile = async () => {
    try {
      const response = await fetch('/api/user/profile')
      if (response.ok) {
        const data = await response.json()
        if (data) {
          const fullName = [data.first_name, data.last_name]
            .filter(Boolean)
            .join(' ')
          setUserName(fullName || 'User')
          setUserEmail(data.email || 'user@example.com')
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  const getUserInitials = () => {
    if (userName === 'User') return 'U'
    
    return userName
      .split(' ')
      .map(name => name[0])
      .join('')
      .toUpperCase()
      .substring(0, 2)
  }

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      
      if (response.ok) {
        window.location.href = '/login'
      } else {
        console.error('Logout failed')
      }
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  if (!mounted) {
    return null
  }

  return (
    <header className="relative z-20">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center"
          >
            <Link href="/" className="flex items-center">
              <span className="text-2xl font-bold">
                Ngo<span className="bg-gradient-to-r from-amber-400 to-orange-500 text-transparent bg-clip-text">It</span>
              </span>
            </Link>
          </motion.div>
              
          {/* Center nav - dark pill */}
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="hidden md:flex"
          >
            <div className="bg-black/40 backdrop-blur-md rounded-full border border-white/10 px-1 py-1 flex items-center">
              <Button variant="ghost" className="text-sm text-white/80 hover:text-white rounded-full px-4">
                <span className="flex items-center gap-1">
                  Smart AI
                </span>
              </Button>
              <Button variant="ghost" className="text-sm text-white/80 hover:text-white rounded-full px-4">
                Features
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
              <Button variant="ghost" className="text-sm text-white/80 hover:text-white rounded-full px-4">
                Pricing
              </Button>
              <Link href="/about">
                <Button variant="ghost" className="text-sm text-white/80 hover:text-white rounded-full px-4">
                  About
                </Button>
              </Link>
            </div>
          </motion.div>
            
          {/* Right side buttons */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-center gap-2"
          >
            {isAuthenticated ? (
              <>
                <div className="hidden md:flex">
                  <Link href="/dashboard" className="mr-2">
                    <Button variant="ghost" className="text-white hover:text-white hover:bg-white/10 flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                  
                  {/* User menu */}
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="flex items-center hover:bg-white/10 text-white">
                        <Avatar className="h-8 w-8 border border-white/20">
                          <AvatarImage src="/placeholder-avatar.jpg" />
                          <AvatarFallback className="bg-orange-500/20 text-amber-400">
                            {getUserInitials()}
                          </AvatarFallback>
                        </Avatar>
                        <ChevronDown size={14} className="ml-1.5 text-white/70" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 bg-black/80 border-white/10 text-white backdrop-blur-lg" sideOffset={8}>
                      <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium text-white">{userName}</p>
                          <p className="text-xs text-white/60 truncate">{userEmail}</p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-white/10" />
                      <Link href="/dashboard/settings">
                        <DropdownMenuItem className="cursor-pointer hover:bg-white/10 text-white focus:bg-white/10">
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Settings</span>
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem onClick={handleLogout} className="cursor-pointer hover:bg-white/10 text-white focus:bg-white/10">
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Sign out</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-white hover:text-white hover:bg-white/10">
                    Sign in
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-md">
                    Sign up
                  </Button>
                </Link>
              </>
            )}
            
            {/* Mobile menu button */}
            <div className="flex items-center md:hidden ml-2">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-white/70 hover:text-white hover:bg-white/10"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
      
      {/* Mobile menu */}
      <div className={`${mobileMenuOpen ? "block" : "hidden"} md:hidden absolute top-full left-0 right-0 bg-black/80 backdrop-blur-lg border-t border-white/10 z-50`}>
        <div className="pt-2 pb-3 space-y-1 px-4">
          <Link href="/" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
            Home
          </Link>
          <Link href="/about" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
            About
          </Link>
          <Link href="/pricing" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
            Pricing
          </Link>
          <Link href="/features" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
            Features
          </Link>
          
          {isAuthenticated ? (
            <>
              <Link href="/dashboard" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="block px-3 py-2 text-base font-medium text-white hover:bg-white/10 rounded-md">
                Sign in
              </Link>
              <Link href="/signup" className="block px-3 py-2 text-base font-medium text-white bg-gradient-to-r from-amber-500 to-orange-500 rounded-md my-2">
                <span className="block px-3 py-2">Sign up</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default LandingNavbar 