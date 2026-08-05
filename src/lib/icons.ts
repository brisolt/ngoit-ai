/**
 * Centralized icon imports for better tree-shaking.
 * 
 * This helps avoid importing the entire Lucide library and enables webpack
 * to only include the icons that are actually used in the application.
 */

/**
 * Optimized icon imports using a simpler approach.
 * 
 * Instead of importing each icon individually, this approach creates a precomputed
 * object with only the icons we need.
 */
import { 
  // Navigation
  Home, BookOpen, FileText as FileTextIcon, MessageSquare, Search, 
  Calendar as CalendarIcon, Settings as SettingsIcon, LogOut as LogOutIcon,
  
  // Actions
  Plus, Minus, Edit, Trash, Trash2, Check, X, Save, ArrowLeft, ArrowRight, 
  
  // Features
  GraduationCap, Users, Award, ListChecks, BrainCircuit, Clock, Trophy, 
  AlertCircle, CheckCircle, CheckCircle2, FileQuestion, CalendarDays, 
  ListTodo, BarChart4, ClipboardList, LayoutList  
} from 'lucide-react';

// Export a consolidated object of icons
const Icons = {
  // Navigation
  Home,
  BookOpen,
  FileTextIcon,
  MessageSquare,
  Search,
  CalendarIcon,
  SettingsIcon,
  LogOutIcon,
  
  // Actions
  Plus,
  Minus,
  Edit,
  Trash,
  Trash2,
  Check,
  X,
  Save,
  ArrowLeft,
  ArrowRight,
  
  // Features
  GraduationCap,
  Users,
  Award,
  ListChecks,
  BrainCircuit,
  Clock,
  Trophy,
  AlertCircle,
  CheckCircle,
  CheckCircle2,
  FileQuestion,
  CalendarDays,
  ListTodo,
  BarChart4,
  ClipboardList,
  LayoutList
};

// Default export for easier consumption
export default Icons; 