'use client';

import { useState } from "react";
import { Check, CreditCard, Shield, Clock, Zap } from "lucide-react";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function SubscribePage() {
  const [billing, setBilling] = useState<"monthly" | "annually">("monthly");
  const [selectedPlan, setSelectedPlan] = useState<"free" | "premium" | "pro">("premium");
  const { toast } = useToast();

  const handleSubscribe = () => {
    // In a real app, this would initiate the payment flow
    toast({
      title: `Subscribing to ${selectedPlan} plan`,
      description: "You will be redirected to the payment page.",
    });
  };

  const plans = {
    free: {
      name: "Free",
      price: { monthly: 0, annually: 0 },
      description: "Basic features for students trying out the platform",
      features: [
        "Basic flashcard creation",
        "Limited quiz generation",
        "Basic notes taking",
        "2 subjects"
      ],
      limitations: [
        "No AI features",
        "Limited storage",
        "No advanced analytics"
      ]
    },
    premium: {
      name: "Premium",
      price: { monthly: 9.99, annually: 99.99 },
      description: "Perfect for students and lifelong learners",
      features: [
        "Everything in Free",
        "Unlimited flashcard generation",
        "Advanced quiz creation",
        "Smart notes with AI organization",
        "Basic counselor access",
        "Priority support",
        "10 subjects"
      ]
    },
    pro: {
      name: "Pro",
      price: { monthly: 19.99, annually: 199.99 },
      description: "For professionals and advanced students",
      features: [
        "Everything in Premium",
        "Priority AI generation",
        "Advanced academic counseling",
        "API access for integrations",
        "Unlimited subjects",
        "Team collaboration features"
      ]
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden pb-20">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/20 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[120px] animate-pulse delay-1000" />
      </div>

      <div className="container px-4 py-12 pt-32 mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-5xl mx-auto"
        >
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center px-4 py-1.5 mb-6 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm">
              <span className="text-sm font-medium text-purple-300">Pricing Plans</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-white/60">
              Choose Your Plan
            </h1>
            <p className="mt-3 text-xl text-white/60 max-w-2xl mx-auto">
              Take your learning to the next level with premium features tailored to your needs
            </p>
          </div>

          <div className="flex justify-center mb-12">
            <Tabs defaultValue="monthly" className="w-[320px]" onValueChange={(value) => setBilling(value as "monthly" | "annually")}>
              <TabsList className="grid w-full grid-cols-2 p-1 bg-white/5 border border-white/10 rounded-full">
                <TabsTrigger
                  value="monthly"
                  className="rounded-full text-sm data-[state=active]:bg-purple-600 data-[state=active]:text-white text-white/60 transition-all"
                >
                  Monthly
                </TabsTrigger>
                <TabsTrigger
                  value="annually"
                  className="rounded-full text-sm data-[state=active]:bg-purple-600 data-[state=active]:text-white text-white/60 transition-all"
                >
                  <div className="flex items-center justify-center space-x-1 w-full">
                    <span>Annually</span>
                    <Badge className="text-[10px] py-0 px-1.5 h-4 bg-white/20 text-white border-0 ml-1" variant="secondary">-20%</Badge>
                  </div>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Free Plan */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              onClick={() => setSelectedPlan("free")}
              className="cursor-pointer"
            >
              <GlassCard
                className={`h-full p-0 overflow-hidden transition-all duration-300 ${selectedPlan === "free" ? "ring-2 ring-purple-500/50" : ""}`}
                hoverEffect={true}
              >
                <div className="p-8 border-b border-white/5">
                  <h3 className="text-2xl font-bold text-white">Free</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-4xl font-bold text-white">$0</span>
                    <span className="text-white/40 ml-2">/forever</span>
                  </div>
                  <p className="text-white/60 mt-2 text-sm">{plans.free.description}</p>
                </div>
                <div className="p-8 space-y-6">
                  <div>
                    <p className="font-medium mb-4 text-white/80 text-sm uppercase tracking-wider">Features</p>
                    <ul className="space-y-3">
                      {plans.free.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-sm text-white/70">
                          <Check className="h-4 w-4 mr-3 text-purple-400 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium mb-4 text-white/80 text-sm uppercase tracking-wider">Limitations</p>
                    <ul className="space-y-3">
                      {plans.free.limitations.map((limitation, index) => (
                        <li key={index} className="flex items-start text-sm text-white/40">
                          <span className="h-4 w-4 mr-3 flex items-center justify-center text-white/20 mt-0.5 flex-shrink-0">•</span>
                          <span>{limitation}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-8 mt-auto pt-0">
                  <GradientButton
                    variant={selectedPlan === "free" ? "primary" : "outline"}
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan("free");
                    }}
                  >
                    {selectedPlan === "free" ? "Current Plan" : "Select Plan"}
                  </GradientButton>
                </div>
              </GlassCard>
            </motion.div>

            {/* Premium Plan */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="relative cursor-pointer"
              onClick={() => setSelectedPlan("premium")}
            >
              <div className="absolute -top-4 left-0 right-0 flex justify-center z-10">
                <Badge className="bg-gradient-to-r from-blue-500 via-purple-500 to-orange-500 text-white border-0 px-4 py-1 shadow-lg shadow-purple-500/20">
                  MOST POPULAR
                </Badge>
              </div>
              <GlassCard
                gradient="mixed"
                className={`h-full p-0 overflow-hidden transition-all duration-300 relative ${selectedPlan === "premium" ? "ring-2 ring-purple-500" : ""}`}
                hoverEffect={true}
              >
                <div className="p-8 border-b border-white/5 relative">
                  <h3 className="text-2xl font-bold text-white">Premium</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-4xl font-bold text-white">${billing === "monthly" ? plans.premium.price.monthly : (plans.premium.price.annually / 12).toFixed(2)}</span>
                    <span className="text-white/40 ml-2">/{billing === "monthly" ? "month" : "mo, billed annually"}</span>
                  </div>
                  <p className="text-white/60 mt-2 text-sm">{plans.premium.description}</p>
                </div>
                <div className="p-8 space-y-6 relative">
                  <div>
                    <p className="font-medium mb-4 text-white/80 text-sm uppercase tracking-wider">Everything included</p>
                    <ul className="space-y-3">
                      {plans.premium.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-sm text-white/80">
                          <div className="bg-purple-500/20 p-0.5 rounded-full mr-3 mt-0.5 flex-shrink-0">
                            <Check className="h-3 w-3 text-purple-400" />
                          </div>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-8 mt-auto pt-0 relative">
                  <GradientButton
                    className="w-full shadow-lg shadow-purple-500/20"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan("premium");
                    }}
                  >
                    {selectedPlan === "premium" ? "Selected" : "Select Plan"}
                  </GradientButton>
                </div>
              </GlassCard>
            </motion.div>

            {/* Pro Plan */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              onClick={() => setSelectedPlan("pro")}
              className="cursor-pointer"
            >
              <GlassCard
                className={`h-full p-0 overflow-hidden transition-all duration-300 ${selectedPlan === "pro" ? "ring-2 ring-purple-500/50" : ""}`}
                hoverEffect={true}
              >
                <div className="p-8 border-b border-white/5">
                  <h3 className="text-2xl font-bold text-white">Pro</h3>
                  <div className="mt-4 flex items-baseline">
                    <span className="text-4xl font-bold text-white">${billing === "monthly" ? plans.pro.price.monthly : (plans.pro.price.annually / 12).toFixed(2)}</span>
                    <span className="text-white/40 ml-2">/{billing === "monthly" ? "month" : "mo, billed annually"}</span>
                  </div>
                  <p className="text-white/60 mt-2 text-sm">{plans.pro.description}</p>
                </div>
                <div className="p-8 space-y-6">
                  <div>
                    <p className="font-medium mb-4 text-white/80 text-sm uppercase tracking-wider">Everything included</p>
                    <ul className="space-y-3">
                      {plans.pro.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-sm text-white/70">
                          <Check className="h-4 w-4 mr-3 text-purple-400 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-8 mt-auto pt-0">
                  <GradientButton
                    variant={selectedPlan === "pro" ? "primary" : "outline"}
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan("pro");
                    }}
                  >
                    {selectedPlan === "pro" ? "Selected" : "Select Plan"}
                  </GradientButton>
                </div>
              </GlassCard>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-col items-center mt-16"
          >
            <GradientButton
              onClick={handleSubscribe}
              disabled={selectedPlan === "free"}
              size="lg"
              className="h-14 px-8 rounded-full text-lg font-medium shadow-xl shadow-purple-500/20"
            >
              <CreditCard className="mr-2 h-5 w-5" />
              {selectedPlan === "free" ? "Continue with Free Plan" : `Subscribe to ${selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)}`}
            </GradientButton>

            <div className="flex flex-wrap justify-center items-center gap-8 mt-10 text-white/40">
              <div className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                <span className="text-sm">Secure Payment</span>
              </div>
              <div className="flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                <span className="text-sm">Cancel Anytime</span>
              </div>
              <div className="flex items-center">
                <Zap className="h-5 w-5 mr-2" />
                <span className="text-sm">Instant Access</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-24 border-t border-white/10 pt-16"
          >
            <h2 className="text-2xl font-bold text-center mb-12 text-white">Frequently Asked Questions</h2>
            <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
              {[
                { q: "Can I change my plan later?", a: "Yes, you can upgrade or downgrade your plan at any time from your account settings." },
                { q: "What payment methods do you accept?", a: "We accept all major credit cards and PayPal. Enterprise clients can request invoice payment." },
                { q: "Is there a student discount?", a: "Yes, students with a valid .edu email address can get 20% off any paid plan." },
                { q: "What happens when my trial ends?", a: "You'll automatically be moved to the free plan until you choose to upgrade." }
              ].map((item, i) => (
                <GlassCard key={i} className="p-6">
                  <h3 className="font-bold text-lg mb-3 text-white">{item.q}</h3>
                  <p className="text-white/60 leading-relaxed">{item.a}</p>
                </GlassCard>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}