'use client'

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, User, MessageSquare, ArrowDown, Save, Trash2, Plus, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

// Define the welcome message
const DEFAULT_WELCOME_MESSAGE = "Hello! I'm your academic counselor. How can I help you today?";

// Update the topic type definition to include welcomeMessage property
const COUNSELOR_TOPICS = [
  {
    id: 'general',
    name: 'General Academic Advice',
    description: 'Get guidance on study strategies, time management, and academic planning',
    welcomeMessage: "Hi there! I'm your academic counselor. I can help you with study strategies, time management, and academic planning. What would you like to discuss today?"
  },
  {
    id: 'college',
    name: 'College Applications',
    description: 'Guidance on college selection, applications, essays, and admissions',
    welcomeMessage: "Welcome! I'm here to help with your college application journey. Whether you need help with college selection, application strategies, essays, or understanding admissions requirements, I'm here to assist. What aspect of college applications would you like to discuss?"
  },
  {
    id: 'career',
    name: 'Career Planning',
    description: 'Explore career paths, internships, and professional development',
    welcomeMessage: "Hello! I'm your career planning counselor. I can help you explore different career paths, find internships, or develop professional skills. What career-related questions do you have today?"
  }
];

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface StudentProfileData {
  name?: string;
  grade?: string;
  gpa?: string;
  interests?: string[];
  goals?: string;
  achievements?: string[];
  academicHistory?: string;
}

// Add a utility function to create a new chat (replacing handleCreateNewChat)
const initializeWithWelcomeMessage = (topic: string) => {
  const welcomeMessage = COUNSELOR_TOPICS.find(t => t.id === topic)?.welcomeMessage || DEFAULT_WELCOME_MESSAGE;
  return [{
    id: Date.now().toString(),
    content: welcomeMessage,
    sender: 'ai' as const,
    timestamp: new Date()
  }];
};

const CounselorChat = ({ topic }: { topic: string }) => {
  // State for the chat messages
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessions, setSessions] = useState<Record<string, Message[]>>({});
  const [selectedChat, setSelectedChat] = useState('current');
  const [showSidebar, setShowSidebar] = useState(true);
  const [saveChatName, setSaveChatName] = useState('');
  
  // Student profile state
  const [studentProfile, setStudentProfile] = useState<StudentProfileData>({
    name: "",
    grade: "",
    gpa: "",
    interests: [],
    goals: ""
  });

  // Load student profile from localStorage if available
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem('student-profile');
      if (savedProfile) {
        setStudentProfile(JSON.parse(savedProfile));
      }
    } catch (error) {
      console.error('Failed to load student profile:', error);
    }
  }, []);
  
  // Function to save student profile
  const saveStudentProfile = () => {
    localStorage.setItem('student-profile', JSON.stringify(studentProfile));
    toast({
      title: "Profile saved",
      description: "Your profile has been saved."
    });
  };
  
  // References for auto-scrolling
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  // Load chat history from localStorage based on topic
  useEffect(() => {
    // Load current conversation
    const savedMessages = localStorage.getItem(`chat-history-${topic}`);
    
    if (savedMessages) {
      try {
        // Parse saved messages and convert string timestamps back to Date objects
        const parsedMessages = JSON.parse(savedMessages).map((msg: {id: string; content: string; sender: 'user' | 'ai'; timestamp: string}) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        setMessages(parsedMessages);
      } catch (error) {
        console.error("Error loading chat history:", error);
        setMessages(initializeWithWelcomeMessage(topic));
      }
    } else {
      setMessages(initializeWithWelcomeMessage(topic));
    }

    // Load saved sessions
    const savedSessionsData = localStorage.getItem(`saved-chat-sessions-${topic}`);
    if (savedSessionsData) {
      try {
        const parsed = JSON.parse(savedSessionsData);
        // Convert timestamps back to Date objects for all sessions
        const processedSessions: {[key: string]: Message[]} = {};
        
        Object.keys(parsed).forEach(sessionKey => {
          processedSessions[sessionKey] = parsed[sessionKey].map(
            (msg: {id: string; content: string; sender: 'user' | 'ai'; timestamp: string}) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
            })
          );
        });
        
        setSessions(processedSessions);
      } catch (error) {
        console.error("Error loading saved sessions:", error);
      }
    }
  }, [topic]);

  // Save messages to localStorage when they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`chat-history-${topic}`, JSON.stringify(messages));
    }
  }, [messages, topic]);

  // Scroll to bottom when messages change
  useEffect(() => {
    // Only auto-scroll for new messages, not on initial load
    if (selectedChat === "current" && messages.length > 1) {
      scrollToBottom();
    }
  }, [messages, selectedChat]);

  // Handle scroll position to show/hide scroll button
  useEffect(() => {
    const handleScroll = () => {
      if (chatContainerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
        const isScrolledUp = scrollHeight - scrollTop - clientHeight > 50;
        setShowScrollButton(isScrolledUp);
      }
    };

    const container = chatContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, []);

  const scrollToBottom = () => {
    // Add a slight delay to allow rendering to complete
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage.trim(),
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsProcessing(true);

    // Simulate AI thinking
    setTimeout(() => {
      // Use student context when generating AI responses
      let contextualizedResponse = '';
      
      if (studentProfile && studentProfile.name) {
        // Generate contextual response based on student profile
        if (inputMessage.toLowerCase().includes('major') || inputMessage.toLowerCase().includes('career')) {
          if (studentProfile.interests && studentProfile.interests.length > 0) {
            contextualizedResponse = `Based on your interests in ${studentProfile.interests.join(', ')}, you might want to explore majors like `;
            
            // Suggest majors based on interests
            if (studentProfile.interests.some(i => i.toLowerCase().includes('math') || i.toLowerCase().includes('science'))) {
              contextualizedResponse += 'STEM fields such as Engineering, Computer Science, or Mathematics.';
            } else if (studentProfile.interests.some(i => i.toLowerCase().includes('art') || i.toLowerCase().includes('music'))) {
              contextualizedResponse += 'creative fields such as Fine Arts, Music, or Graphic Design.';
            } else if (studentProfile.interests.some(i => i.toLowerCase().includes('business') || i.toLowerCase().includes('economics'))) {
              contextualizedResponse += 'Business, Economics, or Finance.';
            } else {
              contextualizedResponse += 'fields that align with your personal interests and strengths.';
            }
          }
        } else if (inputMessage.toLowerCase().includes('college') || inputMessage.toLowerCase().includes('university')) {
          if (studentProfile.gpa) {
            const gpa = parseFloat(studentProfile.gpa);
            if (gpa >= 3.7) {
              contextualizedResponse = `With your strong GPA of ${studentProfile.gpa}, you might want to consider applying to more competitive schools. `;
            } else if (gpa >= 3.0) {
              contextualizedResponse = `With your solid GPA of ${studentProfile.gpa}, you have many good college options. `;
            }
          }
        }
      }

      const aiResponses: Record<string, string[]> = {
        'k12': [
          "That's a great question about K-12 education! Based on research, developing strong study habits early can significantly impact academic success. Would you like some specific techniques for your grade level?",
          "Extracurricular activities are indeed important for college applications. They show dedication, leadership, and passion. The best approach is to focus on a few activities you truly enjoy rather than spreading yourself too thin.",
          "When preparing for standardized tests, consistent practice over time is more effective than cramming. Have you tried using practice tests to identify your weak areas?",
          "Time management is crucial for balancing academics and activities. Breaking down your study time into focused 25-minute sessions with short breaks (the Pomodoro technique) can help maximize your productivity."
        ],
        'college': [
          "Great question about college planning! When looking at colleges, consider factors beyond rankings: program strength in your field of interest, location, campus culture, and financial aid opportunities all matter.",
          "For college essays, admissions officers are looking for authenticity and insight into who you are. Focus on sharing a personal story that reveals your character rather than listing achievements.",
          "Regarding financial aid, make sure to complete your FAFSA as early as possible. Also look into school-specific scholarships and external scholarship opportunities - many go unclaimed each year!",
          "Early decision applications show schools you're serious, but remember they're binding. Only apply early decision if it's truly your first choice and the financial aid package isn't a major concern."
        ],
        'career': [
          "That's an excellent question about career planning! When exploring potential careers, consider shadowing professionals or finding internships to get hands-on experience in fields you're curious about.",
          "Building a professional network is incredibly valuable. LinkedIn is a good starting point, but also look for industry-specific events and communities where you can meet people in your desired field.",
          "For skill development, consider taking online courses in your area of interest. Many platforms offer certificates that can enhance your resume and demonstrate your commitment to professional growth.",
          "When preparing for interviews, researching the company thoroughly and practicing your responses to common questions can greatly improve your confidence and performance."
        ]
      };

      // Choose a response based on the topic, or use a default if topic doesn't match
      const availableResponses = aiResponses[topic] || [
        "Thanks for your question. I'm here to help with any academic or career guidance you need.",
        "That's an interesting point. Let me share some advice based on current educational research.",
        "I appreciate you sharing that. What specific aspects would you like more guidance on?",
        "Great question! There are several approaches you could consider in this situation."
      ];
      
      // Select a response, potentially using the contextualized info
      let responseText = availableResponses[Math.floor(Math.random() * availableResponses.length)];
      
      if (contextualizedResponse) {
        responseText = contextualizedResponse + " " + responseText;
      }

      const aiMessage: Message = {
        id: Date.now().toString(),
        content: responseText,
        sender: 'ai',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      setIsProcessing(false);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const clearChatHistory = () => {
    localStorage.removeItem(`chat-history-${topic}`);
    setMessages(initializeWithWelcomeMessage(topic));
    toast({
      title: "Chat history cleared",
      description: "Your conversation history has been cleared."
    });
  };

  const saveCurrentSession = () => {
    if (messages.length <= 1) {
      toast({
        title: "Nothing to save",
        description: "You need more messages to save this conversation."
      });
      return;
    }

    // Use the saveChatName if provided, otherwise generate a timestamp-based ID
    const sessionId = saveChatName.trim() ? saveChatName : `Chat ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
    
    const updatedSessions = {
      ...sessions,
      [sessionId]: messages
    };
    
    setSessions(updatedSessions);
    localStorage.setItem(`saved-chat-sessions-${topic}`, JSON.stringify(updatedSessions));
    
    // Clear the save chat name after saving
    setSaveChatName('');
    
    toast({
      title: "Conversation saved",
      description: "Your conversation has been saved."
    });
  };

  const loadSession = (sessionId: string) => {
    const session = sessions[sessionId];
    if (session) {
      setMessages(session);
      setSelectedChat(sessionId);
      toast({
        title: "Session loaded",
        description: "Previous conversation loaded."
      });
    }
  };

  const deleteSession = (sessionId: string) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [sessionId]: _unused, ...remainingSessions } = sessions;
    setSessions(remainingSessions);
    localStorage.setItem(`saved-chat-sessions-${topic}`, JSON.stringify(remainingSessions));
    
    // If the deleted session was the selected one, switch to current chat
    if (selectedChat === sessionId) {
      setSelectedChat("current");
    }
    
    toast({
      title: "Session deleted",
      description: "The saved conversation has been removed."
    });
  };

  // Fix the createNewChat function
  const createNewChat = () => {
    // Only save current conversation if it has meaningful content AND isn't already a saved session
    if (messages.length > 1 && selectedChat === "current") {
      saveCurrentSession();
    }
    
    // Initialize with a new welcome message
    setMessages(initializeWithWelcomeMessage(topic));
    setSelectedChat("current");
    
    toast({
      title: "New conversation started",
      description: "You can now start a new chat."
    });
  };

  const renderMessages = (messageList: Message[]) => {
    return messageList.map((message) => {
      const isUser = message.sender === 'user';

      return (
        <div 
          key={message.id} 
          className={`${isUser ? 'bg-transparent' : 'bg-[#F5EBE0]/30'} px-4 py-6 border-b border-gray-100 last:border-0`}
        >
          <div className="flex max-w-4xl mx-auto">
            <div className={`w-8 h-8 rounded-full flex-shrink-0 mr-3 flex items-center justify-center ${isUser ? 'bg-[#D6CCC2]' : 'bg-[#D5BDAF]'}`}>
              {isUser ? (
                <User className="h-4 w-4 text-white" />
              ) : (
                <MessageSquare className="h-4 w-4 text-white" />
              )}
            </div>
            
            <div className="flex-1">
              <div className="text-sm font-medium mb-1 text-gray-800">
                {isUser ? 'You' : 'Academic Counselor'}
              </div>
              <div className="prose prose-sm whitespace-pre-wrap">
                {message.content}
              </div>
            </div>
          </div>
        </div>
      );
    });
  };

  // Update chat preview function to show "New Chat" for conversations without user messages
  const getChatPreview = (sessionMessages: Message[]) => {
    const firstUserMsg = sessionMessages.find(m => m.sender === 'user');
    if (!firstUserMsg) {
      return "New Chat";
    }
    return firstUserMsg.content.substring(0, 40) + (firstUserMsg.content.length > 40 ? '...' : '');
  };

  return (
    <div className="flex flex-col h-screen max-h-screen w-full overflow-hidden bg-white">
      <Toaster />
      
      <div className="flex h-full w-full overflow-hidden">
        {/* Session sidebar */}
        {showSidebar && (
          <div className="w-72 border-r border-gray-200 flex flex-col h-full bg-gray-50">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-semibold text-lg">Saved Chats</h2>
              <Button onClick={createNewChat} size="sm" variant="ghost">
                <Plus size={16} />
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <div 
                className={`p-3 cursor-pointer ${selectedChat === 'current' ? 'bg-blue-100' : 'hover:bg-gray-100'}`} 
                onClick={() => setSelectedChat('current')}
              >
                <div className="font-medium truncate">Current Session</div>
                <div className="text-sm text-gray-500 truncate">
                  {messages.length > 0 ? getChatPreview(messages) : "New conversation"}
                </div>
              </div>
              
              {/* Render saved sessions */}
              {Object.keys(sessions).map(sessionId => (
                <div 
                  key={sessionId}
                  className={`p-3 cursor-pointer ${selectedChat === sessionId ? 'bg-blue-100' : 'hover:bg-gray-100'} group`}
                >
                  <div className="flex justify-between items-center">
                    <div 
                      className="flex-1 truncate font-medium"
                      onClick={() => loadSession(sessionId)}
                    >
                      {sessionId}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 h-6 w-6"
                      onClick={() => deleteSession(sessionId)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                  <div 
                    className="text-sm text-gray-500 truncate"
                    onClick={() => loadSession(sessionId)}
                  >
                    {getChatPreview(sessions[sessionId])}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Main chat container */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center">
              <Button 
                variant="ghost" 
                size="icon"
                className="mr-2"
                onClick={() => setShowSidebar(!showSidebar)}
              >
                <ChevronDown className={`transform ${showSidebar ? 'rotate-90' : '-rotate-90'} transition-transform duration-200`} />
              </Button>
              
              <h2 className="font-semibold text-lg">
                {COUNSELOR_TOPICS.find(t => t.id === topic)?.name || "Academic Counselor"}
              </h2>
            </div>
            
            <div className="flex space-x-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    Edit Profile
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Student Profile</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Name</label>
                      <Input 
                        value={studentProfile.name || ""}
                        onChange={(e) => setStudentProfile({...studentProfile, name: e.target.value})}
                        placeholder="Your name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Grade Level</label>
                      <Input 
                        value={studentProfile.grade || ""}
                        onChange={(e) => setStudentProfile({...studentProfile, grade: e.target.value})}
                        placeholder="e.g., 11th grade, college freshman"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">GPA</label>
                      <Input 
                        value={studentProfile.gpa || ""}
                        onChange={(e) => setStudentProfile({...studentProfile, gpa: e.target.value})}
                        placeholder="Your GPA"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Interests (comma separated)</label>
                      <Input 
                        value={studentProfile.interests?.join(", ") || ""}
                        onChange={(e) => setStudentProfile({
                          ...studentProfile, 
                          interests: e.target.value.split(',').map(i => i.trim()).filter(i => i)
                        })}
                        placeholder="Math, Science, Art, etc."
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Academic Goals</label>
                      <Textarea 
                        value={studentProfile.goals || ""}
                        onChange={(e) => setStudentProfile({...studentProfile, goals: e.target.value})}
                        placeholder="What are your academic goals?"
                        className="min-h-24"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={saveStudentProfile}>Save Profile</Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={clearChatHistory}
              >
                Clear Chat
              </Button>
              
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Save size={16} className="mr-1" />
                    Save
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Save Chat</DialogTitle>
                  </DialogHeader>
                  <div className="py-4">
                    <Input 
                      value={saveChatName}
                      onChange={(e) => setSaveChatName(e.target.value)}
                      placeholder="Chat name"
                      className="mb-4"
                    />
                    <Button 
                      onClick={saveCurrentSession} 
                      disabled={!saveChatName.trim()}
                    >
                      Save Chat
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          
          <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 pt-0"
          >
            {selectedChat === 'current'
              ? renderMessages(messages)
              : selectedChat in sessions
                ? renderMessages(sessions[selectedChat])
                : renderMessages(messages)
            }
            <div ref={messagesEndRef} />
            {showScrollButton && (
              <button
                className="fixed bottom-20 right-6 bg-white border border-gray-300 shadow-md rounded-full p-2"
                onClick={scrollToBottom}
              >
                <ArrowDown size={20} />
              </button>
            )}
          </div>
          
          <div className="p-4 border-t border-gray-200">
            <div className="flex space-x-2">
              <Textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                className="flex-1 resize-none"
                rows={2}
                disabled={isProcessing}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || isProcessing}
                className="self-end"
              >
                {isProcessing ? (
                  <div className="flex items-center">
                    <div className="animate-spin h-4 w-4 rounded-full border-t-2 border-white border-opacity-50 mr-2"></div>
                    <span>Processing</span>
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Send className="h-5 w-5 mr-1" />
                    <span>Send</span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Loading component to display while data is being fetched
function CounselorPageLoading() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="h-12 w-full max-w-md rounded-md bg-gray-100 animate-pulse"></div>
      <div className="h-64 w-full rounded-md bg-gray-100 animate-pulse"></div>
      <div className="h-12 w-1/3 rounded-md bg-gray-100 animate-pulse"></div>
    </div>
  )
}

// Original component that uses useSearchParams
function CounselorPageContent() {
  const searchParams = useSearchParams();
  const topicId = searchParams.get('topic') || 'general';
  
  return (
    <div className="h-screen w-full overflow-hidden">
      <CounselorChat topic={topicId} />
    </div>
  );
}

export default function CounselorPage() {
  return (
    <Suspense fallback={<CounselorPageLoading />}>
      <CounselorPageContent />
    </Suspense>
  );
} 