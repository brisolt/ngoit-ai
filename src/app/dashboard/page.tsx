'use client'

import { useState, useEffect } from "react";
import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, LayoutList, FileText, Calendar, Search, MessageSquare, CalendarClock, Activity, Plus, ChevronRight, Clock, Zap, Trophy, Target, CheckCircle2, Sparkles, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

interface FlashcardDueCard {
  id: string;
  card_front: string;
  deck_id: string;
  next_review_at: string;
  deck_name?: string;
}

interface UserActivity {
  id: string;
  activity_type: string;
  resource_type: string;
  resource_id: string;
  metadata: {
    title?: string;
    score?: number;
    count?: number;
    name?: string;
  };
  created_at: string;
}

interface StudyStreak {
  streak_days: number;
  last_study_date: string;
  day_log: Record<string, boolean>;
}

interface FlashcardWithDeck extends FlashcardDueCard {
  flashcards?: {
    deck_id: string;
  };
}

interface UserData {
  firstName: string;
  lastName: string;
  email: string;
}

export default function DashboardPage() {
  const [studyStreak, setStudyStreak] = useState<StudyStreak>({
    streak_days: 0,
    last_study_date: new Date().toISOString().split('T')[0],
    day_log: {}
  });
  const [dueCards, setDueCards] = useState<FlashcardDueCard[]>([]);
  const [recentActivities, setRecentActivities] = useState<UserActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // User data
  const [userData, setUserData] = useState<UserData>({
    firstName: "",
    lastName: "",
    email: ""
  });

  // Subscription information
  const [subscription, setSubscription] = useState({
    plan: "Free",
    status: "Active",
    nextPaymentDate: "",
    endDate: "",
    price: ""
  });

  // Current week days for streak display
  const [weekDays, setWeekDays] = useState<{ day: string, active: boolean }[]>([]);

  // Filter states
  const [activityFilter, setActivityFilter] = useState('all');

  // Load user data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        // Fetch user profile
        try {
          const profileRes = await fetch('/api/user/profile');
          const userData = await profileRes.json();

          if (userData) {
            setUserData({
              firstName: userData.first_name || "Student",
              lastName: userData.last_name || "",
              email: userData.email || ""
            });
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }

        // Fetch flashcard decks
        await fetch('/api/flashcard-decks');

        // Fetch quizzes
        await fetch('/api/quiz');

        // Fetch due cards
        const dueCardsRes = await fetch('/api/flashcard-progress?due=true');
        const dueCardsData = await dueCardsRes.json();
        if (dueCardsData?.progress) {
          // Add deck name to each due card
          const dueCardsWithDetails = await Promise.all(
            dueCardsData.progress.map(async (card: FlashcardWithDeck) => {
              if (card.flashcards?.deck_id) {
                const deckRes = await fetch(`/api/flashcard-decks/${card.flashcards.deck_id}`);
                const deckData = await deckRes.json();
                return {
                  ...card,
                  deck_name: deckData.name || deckData.title || "Untitled Deck"
                };
              }
              return card;
            })
          );
          setDueCards(dueCardsWithDetails);
        }

        // Fetch user activity
        const activityRes = await fetch('/api/user/activity?limit=10');
        const activityData = await activityRes.json();
        if (activityData?.activities) {
          setRecentActivities(activityData.activities);
        }

        // Fetch study streak
        const streakRes = await fetch('/api/user/streak');
        const streakData = await streakRes.json();
        if (streakData?.streak) {
          setStudyStreak(streakData.streak);

          // Setup week days
          const today = new Date();
          const weekday = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
          const days = [];

          for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(today.getDate() - today.getDay() + i);
            const dateStr = date.toISOString().split('T')[0];
            days.push({
              day: weekday[i],
              active: streakData.streak.day_log[dateStr] || false
            });
          }
          setWeekDays(days);
        }

        // Fetch subscription info
        const subRes = await fetch('/api/user/subscription');
        const subData = await subRes.json();
        if (subData?.subscription) {
          const plan = subData.subscription.plan || {};
          setSubscription({
            plan: plan.name || "Free",
            status: subData.subscription.active ? "Active" : "Inactive",
            nextPaymentDate: subData.subscription.period_end || "",
            endDate: subData.subscription.period_end || "",
            price: plan.Price || ""
          });
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Format activity for display
  const formatActivity = (activity: UserActivity) => {
    const metadata = activity.metadata || {};
    const title = metadata.title || metadata.name || "Untitled";

    switch (activity.resource_type) {
      case 'flashcard':
      case 'flashcard_deck':
        return {
          type: 'flashcard',
          title: title,
          count: metadata.count,
          date: formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
        };
      case 'quiz':
        return {
          type: 'quiz',
          title: title,
          score: metadata.score,
          date: formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
        };
      case 'smart_note':
        return {
          type: 'note',
          title: title,
          date: formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
        };
      case 'summarize':
        return {
          type: 'summary',
          title: title,
          date: formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
        };
      default:
        return {
          type: 'other',
          title: title,
          date: formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })
        };
    }
  };

  // Format due date for display
  const formatDueDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date <= today) {
      return "Today";
    } else if (date <= tomorrow) {
      return "Tomorrow";
    } else {
      return formatDistanceToNow(date, { addSuffix: true });
    }
  };

  // Convert activities for display
  const displayActivities = recentActivities.map(formatActivity);

  // Get first name for display
  const displayName = userData.firstName || "Student";

  // Loading state
  if (isLoading) {
    return (
      <div className="container px-4 py-8 max-w-7xl mx-auto">
        <div className="w-full space-y-8">
          <div className="flex items-center justify-between animate-pulse">
            <div className="h-10 bg-white/10 rounded w-1/3"></div>
            <div className="h-10 bg-white/10 rounded w-32"></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse"></div>
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-72 bg-white/5 rounded-xl animate-pulse"></div>
            ))}
          </div>
          <div className="h-96 bg-white/5 rounded-xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  return (
    <motion.div
      className="container px-4 py-8 max-w-7xl mx-auto"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="w-full space-y-8">
        {/* Welcome header with subscription badge */}
        <motion.div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          variants={itemVariants}
        >
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">{displayName}</span>
                <Sparkles className="h-6 w-6 text-yellow-400 animate-pulse" />
              </h1>
            </div>
            <p className="text-gray-400">
              Ready to continue your learning journey?
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 text-xs font-medium bg-purple-500/10 text-purple-300 rounded-full border border-purple-500/20 backdrop-blur-sm">
              {subscription.plan} Plan
            </div>
            <Link href="/dashboard/settings">
              <Button variant="outline" className="border-white/10 bg-white/5 hover:bg-white/10 text-white">
                Manage Plan
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Quick actions - Glass Cards */}
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-4 gap-4"
          variants={itemVariants}
        >
          {[
            { href: "/dashboard/flashcards", icon: BookOpen, label: "Flashcards", color: "text-blue-400", gradient: "from-blue-500/20 to-cyan-500/20", border: "group-hover:border-blue-500/50" },
            { href: "/dashboard/quizzes", icon: LayoutList, label: "Quizzes", color: "text-purple-400", gradient: "from-purple-500/20 to-pink-500/20", border: "group-hover:border-purple-500/50" },
            { href: "/dashboard/smart-notes", icon: FileText, label: "Smart Notes", color: "text-green-400", gradient: "from-green-500/20 to-emerald-500/20", border: "group-hover:border-green-500/50" },
            { href: "/dashboard/summarizer", icon: Search, label: "Summarize", color: "text-amber-400", gradient: "from-amber-500/20 to-orange-500/20", border: "group-hover:border-amber-500/50" }
          ].map((action, i) => (
            <Link href={action.href} key={i}>
              <GlassCard
                className={`h-full hover:scale-[1.02] transition-all duration-300 group cursor-pointer ${action.border}`}
              >
                <div className="p-6 flex flex-col items-center text-center gap-4">
                  <div className={`p-4 rounded-2xl bg-gradient-to-br ${action.gradient} group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                    <action.icon className={`h-8 w-8 ${action.color}`} />
                  </div>
                  <span className="font-medium text-white group-hover:text-white/90 transition-colors">{action.label}</span>
                </div>
              </GlassCard>
            </Link>
          ))}
        </motion.div>

        {/* Stats and streak section */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Study Streak */}
          <motion.div variants={itemVariants}>
            <GlassCard className="h-full relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <Zap className="h-32 w-32 text-amber-500" />
              </div>
              <div className="p-6 flex flex-col h-full">
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-white">Study Streak</h3>
                    <p className="text-sm text-gray-400">Keep your momentum going</p>
                  </div>
                </div>

                <div className="flex items-center justify-between w-full mb-8 bg-white/5 p-4 rounded-2xl border border-white/5">
                  <div className="text-center flex-1">
                    <div className="text-4xl font-bold text-white mb-1">{studyStreak.streak_days}</div>
                    <div className="text-xs text-gray-400 uppercase tracking-wider">Current Streak</div>
                  </div>
                  <div className="h-12 w-px bg-white/10 mx-4"></div>
                  <div className="text-center flex-1">
                    <div className="text-4xl font-bold text-white mb-1">{Math.max(studyStreak.streak_days, 5)}</div>
                    <div className="text-xs text-gray-400 uppercase tracking-wider">Best Streak</div>
                  </div>
                </div>

                <div className="w-full mb-6">
                  <div className="flex justify-between">
                    {weekDays.map((day, i) => (
                      <div key={i} className="flex flex-col items-center gap-2">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${day.active
                          ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/20 scale-110'
                          : 'bg-white/5 text-gray-500 border border-white/5'
                          }`}>
                          {day.active ? <CheckCircle2 className="h-5 w-5" /> : day.day}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-auto">
                  <Link href="/dashboard/flashcards" className="w-full">
                    <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0 shadow-lg shadow-amber-500/20">
                      Continue Studying
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          {/* Upcoming Due Cards */}
          <motion.div variants={itemVariants}>
            <GlassCard className="h-full flex flex-col">
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-white">Upcoming Reviews</h3>
                    <p className="text-sm text-gray-400">Spaced repetition schedule</p>
                  </div>
                </div>

                {dueCards.length > 0 ? (
                  <div className="space-y-3 flex-1">
                    {dueCards.slice(0, 4).map((card) => (
                      <div
                        key={card.id}
                        className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center hover:bg-white/10 transition-colors group cursor-pointer"
                      >
                        <div className="flex-1 mr-4 min-w-0">
                          <p className="font-medium text-sm text-gray-200 truncate group-hover:text-white transition-colors">{card.card_front}</p>
                          <div className="flex items-center text-xs text-gray-500 mt-1 space-x-2">
                            <span className="bg-blue-500/10 text-blue-300 px-1.5 py-0.5 rounded text-[10px] border border-blue-500/20">
                              {card.deck_name}
                            </span>
                            <span>•</span>
                            <span className="flex items-center text-gray-400">
                              <Clock className="h-3 w-3 mr-1" />
                              {formatDueDate(card.next_review_at)}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-gray-600 group-hover:text-white transition-colors" />
                      </div>
                    ))}
                    {dueCards.length > 4 && (
                      <div className="text-center text-xs text-gray-500 py-2">
                        +{dueCards.length - 4} more cards due soon
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center flex-1 text-center py-8">
                    <div className="bg-green-500/10 p-4 rounded-full mb-4 ring-1 ring-green-500/20">
                      <Trophy className="h-8 w-8 text-green-400" />
                    </div>
                    <h3 className="font-medium text-white">All caught up!</h3>
                    <p className="text-sm text-gray-400 mt-1 max-w-[200px]">You've reviewed all your due cards. Great job!</p>
                  </div>
                )}

                <div className="mt-6">
                  <Link href="/dashboard/flashcards" className="w-full">
                    <Button variant="outline" className="w-full border-white/10 bg-white/5 hover:bg-white/10 text-white">
                      Review All Cards
                    </Button>
                  </Link>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* Recent activity */}
        <motion.div variants={itemVariants}>
          <GlassCard>
            <div className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-white">Recent Activity</h3>
                    <p className="text-sm text-gray-400">Your latest learning sessions</p>
                  </div>
                </div>
                <Tabs defaultValue="all" className="w-full sm:w-auto" onValueChange={setActivityFilter}>
                  <TabsList className="grid w-full grid-cols-4 h-9 bg-white/5 border border-white/10">
                    <TabsTrigger value="all" className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white">All</TabsTrigger>
                    <TabsTrigger value="flashcards" className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white">Cards</TabsTrigger>
                    <TabsTrigger value="quizzes" className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white">Quiz</TabsTrigger>
                    <TabsTrigger value="notes" className="text-xs data-[state=active]:bg-purple-600 data-[state=active]:text-white">Notes</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <div className="space-y-1">
                {displayActivities.length > 0 ? (
                  displayActivities
                    .filter(a => activityFilter === 'all' ||
                      (activityFilter === 'flashcards' && a.type === 'flashcard') ||
                      (activityFilter === 'quizzes' && a.type === 'quiz') ||
                      (activityFilter === 'notes' && (a.type === 'note' || a.type === 'summary')))
                    .map((activity, index) => (
                      <div key={index} className="p-4 rounded-xl hover:bg-white/5 transition-colors flex items-start gap-4 group">
                        <div className={`p-2.5 rounded-xl shrink-0 shadow-lg ${activity.type === 'quiz' ? 'bg-purple-500/20 text-purple-400 ring-1 ring-purple-500/30' :
                          activity.type === 'flashcard' ? 'bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/30' :
                            activity.type === 'note' ? 'bg-green-500/20 text-green-400 ring-1 ring-green-500/30' :
                              'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/30'
                          }`}>
                          {activity.type === 'quiz' && <LayoutList className="h-5 w-5" />}
                          {activity.type === 'flashcard' && <BookOpen className="h-5 w-5" />}
                          {activity.type === 'note' && <FileText className="h-5 w-5" />}
                          {activity.type === 'summary' && <Search className="h-5 w-5" />}
                          {activity.type === 'other' && <MessageSquare className="h-5 w-5" />}
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                          <div className="flex justify-between items-start mb-1">
                            <p className="font-medium text-sm text-gray-200 truncate pr-4 group-hover:text-white transition-colors">{activity.title}</p>
                            <span className="text-xs text-gray-500 whitespace-nowrap">{activity.date}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="capitalize px-2 py-0.5 rounded-full bg-white/5 border border-white/5">{activity.type}</span>
                            {activity.score !== undefined && (
                              <>
                                <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                                <span className={activity.score >= 80 ? "text-green-400 font-medium" : "text-gray-400"}>Score: {activity.score}%</span>
                              </>
                            )}
                            {activity.count !== undefined && (
                              <>
                                <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                                <span>{activity.count} cards</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <div className="bg-white/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ring-1 ring-white/10">
                      <Activity className="h-8 w-8 text-gray-600" />
                    </div>
                    <p className="font-medium text-gray-400">No recent activity found</p>
                    <p className="text-sm mt-1">Start studying to see your progress here!</p>
                  </div>
                )}
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </motion.div>
  );
}
