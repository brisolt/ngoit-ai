'use client'

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Search, Calendar, MapPin, BookOpen, ArrowLeft, Clock, Users } from "lucide-react";
import Link from "next/link";

interface Activity {
  id: string;
  name: string;
  type: string;
  virtual: boolean;
  timeCommitment: string;
  deadline?: string;
  location?: string;
  description: string;
  tags: string[];
  website: string;
}

interface Scholarship {
  id: string;
  name: string;
  amount: string;
  deadline: string;
  eligibility: string[];
  description: string;
  website: string;
}

interface College {
  id: string;
  name: string;
  location: string;
  type: string;
  acceptanceRate: string;
  topMajors: string[];
  description: string;
  website: string;
}

export default function CounselorResourcesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  
  // Mock data
  const activities: Activity[] = [
    {
      id: "1",
      name: "National Science Olympiad",
      type: "Competition",
      virtual: false,
      timeCommitment: "Medium",
      deadline: "November 15, 2025",
      description: "A national STEM competition where students compete in events related to various scientific disciplines.",
      tags: ["Science", "Competition", "STEM", "Team-based"],
      website: "#"
    },
    {
      id: "2",
      name: "Volunteer Tutoring Program",
      type: "Volunteer",
      virtual: true,
      timeCommitment: "Flexible",
      description: "Tutor K-12 students online in subjects you excel at. Great for building teaching and communication skills.",
      tags: ["Volunteer", "Teaching", "Community Service"],
      website: "#"
    },
    {
      id: "3",
      name: "Model United Nations",
      type: "Club",
      virtual: false,
      timeCommitment: "High",
      description: "An educational simulation where students learn about diplomacy, international relations, and the United Nations.",
      tags: ["Leadership", "Public Speaking", "International Relations"],
      website: "#"
    },
    {
      id: "4",
      name: "Summer Research Program",
      type: "Internship",
      virtual: false,
      timeCommitment: "High",
      deadline: "February 1, 2026",
      location: "Various Universities",
      description: "Research opportunities for high school and undergraduate students at participating universities.",
      tags: ["Research", "STEM", "Summer Program"],
      website: "#"
    },
    {
      id: "5",
      name: "Coding Competition",
      type: "Competition",
      virtual: true,
      timeCommitment: "Low",
      deadline: "Monthly deadlines",
      description: "Online coding challenges that test problem-solving and programming skills.",
      tags: ["Coding", "Computer Science", "Competition"],
      website: "#"
    },
  ];

  const scholarships: Scholarship[] = [
    {
      id: "1",
      name: "Future Leaders Scholarship",
      amount: "$10,000",
      deadline: "March 15, 2026",
      eligibility: ["High school senior", "3.5+ GPA", "Leadership experience"],
      description: "Merit-based scholarship for students who demonstrate leadership potential and academic excellence.",
      website: "#"
    },
    {
      id: "2",
      name: "STEM Excellence Award",
      amount: "$5,000 (renewable)",
      deadline: "January 30, 2026",
      eligibility: ["Pursuing STEM major", "3.7+ GPA", "Research experience preferred"],
      description: "Scholarship for outstanding students pursuing careers in Science, Technology, Engineering, or Mathematics.",
      website: "#"
    },
    {
      id: "3",
      name: "Community Service Scholarship",
      amount: "$2,500",
      deadline: "April 1, 2026",
      eligibility: ["100+ hours community service", "2.8+ GPA"],
      description: "Awarded to students who have made significant contributions to their communities through volunteer work.",
      website: "#"
    },
  ];

  const colleges: College[] = [
    {
      id: "1",
      name: "Tech Institute University",
      location: "Boston, MA",
      type: "Private Research University",
      acceptanceRate: "7%",
      topMajors: ["Computer Science", "Engineering", "Mathematics"],
      description: "A prestigious institution known for its rigorous STEM programs and innovative research opportunities.",
      website: "#"
    },
    {
      id: "2",
      name: "Liberal Arts College",
      location: "Portland, OR",
      type: "Private Liberal Arts College",
      acceptanceRate: "15%",
      topMajors: ["English", "Psychology", "Environmental Studies"],
      description: "A well-respected liberal arts college focusing on interdisciplinary education and critical thinking.",
      website: "#"
    },
    {
      id: "3",
      name: "State University",
      location: "Austin, TX",
      type: "Public Research University",
      acceptanceRate: "32%",
      topMajors: ["Business", "Engineering", "Communications"],
      description: "A large public university offering a wide range of majors with strong alumni connections.",
      website: "#"
    },
  ];
  
  // Filter and search logic
  const filteredActivities = activities.filter(activity => {
    const matchesSearch = 
      activity.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      activity.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      activity.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      
    if (activeFilter === "all") return matchesSearch;
    return matchesSearch && activity.type.toLowerCase() === activeFilter.toLowerCase();
  });
  
  const filteredScholarships = scholarships.filter(scholarship => 
    scholarship.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    scholarship.description.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const filteredColleges = colleges.filter(college => 
    college.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    college.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    college.topMajors.some(major => major.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  const activityTypeColors: Record<string, string> = {
    "Competition": "bg-gray-100 text-gray-800",
    "Volunteer": "bg-gray-200 text-gray-800",
    "Club": "bg-gray-100 text-gray-800",
    "Internship": "bg-gray-200 text-gray-800"
  };

  return (
    <div className="container px-4 py-8 mx-auto">
      
      <div className="flex items-center mb-8">
        <Link href="/dashboard/counselor" className="mr-4">
          <Button variant="ghost" size="sm" className="text-gray-700">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Counselor
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Educational Resources</h1>
          <p className="text-gray-500">
            Browse opportunities for high school and college students
          </p>
        </div>
      </div>
      
      <div className="flex items-center justify-between mb-6">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input 
            placeholder="Search resources by name, description, or tags..." 
            className="pl-10 border-gray-300"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
      
      <Tabs defaultValue="activities" className="mb-8">
        <TabsList className="mb-4">
          <TabsTrigger value="activities">Extracurricular Activities</TabsTrigger>
          <TabsTrigger value="scholarships">Scholarships</TabsTrigger>
          <TabsTrigger value="colleges">College Profiles</TabsTrigger>
        </TabsList>
        
        <TabsContent value="activities">
          <div className="mb-4 space-x-2">
            <Button
              variant={activeFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter("all")}
              className={activeFilter === "all" ? "bg-gray-900 text-white" : "text-gray-700 border-gray-300"}
            >
              All
            </Button>
            <Button
              variant={activeFilter === "competition" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter("competition")}
              className={activeFilter === "competition" ? "bg-gray-900 text-white" : "text-gray-700 border-gray-300"}
            >
              Competitions
            </Button>
            <Button
              variant={activeFilter === "volunteer" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter("volunteer")}
              className={activeFilter === "volunteer" ? "bg-gray-900 text-white" : "text-gray-700 border-gray-300"}
            >
              Volunteer
            </Button>
            <Button
              variant={activeFilter === "club" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter("club")}
              className={activeFilter === "club" ? "bg-gray-900 text-white" : "text-gray-700 border-gray-300"}
            >
              Clubs
            </Button>
            <Button
              variant={activeFilter === "internship" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter("internship")}
              className={activeFilter === "internship" ? "bg-gray-900 text-white" : "text-gray-700 border-gray-300"}
            >
              Internships
            </Button>
          </div>
          
          {filteredActivities.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredActivities.map(activity => (
                <Card key={activity.id} className="border border-gray-200 bg-white hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <Badge variant="outline" className={`${activityTypeColors[activity.type] || 'bg-gray-100'} mb-2 self-start`}>
                      {activity.type}
                    </Badge>
                    <CardTitle className="text-lg">{activity.name}</CardTitle>
                    <CardDescription>{activity.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-600">
                        <Clock className="h-4 w-4 mr-2" />
                        <span>Time Commitment: {activity.timeCommitment}</span>
                      </div>
                      
                      {activity.deadline && (
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-2" />
                          <span>Deadline: {activity.deadline}</span>
                        </div>
                      )}
                      
                      {activity.location && (
                        <div className="flex items-center text-gray-600">
                          <MapPin className="h-4 w-4 mr-2" />
                          <span>{activity.location}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <Badge variant={activity.virtual ? 'default' : 'outline'} className={activity.virtual ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800'}>
                          {activity.virtual ? 'Virtual' : 'In-Person'}
                        </Badge>
                      </div>
                      
                      <div className="pt-2">
                        <div className="flex flex-wrap gap-1">
                          {activity.tags.map((tag, i) => (
                            <Badge key={i} variant="outline" className="bg-gray-50 text-gray-700">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div className="pt-2">
                        <Button variant="outline" size="sm" className="w-full text-gray-700 border-gray-300">
                          <BookOpen className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">No activities found matching your search criteria</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="scholarships">
          {filteredScholarships.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredScholarships.map(scholarship => (
                <Card key={scholarship.id} className="border border-gray-200 bg-white hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>{scholarship.name}</CardTitle>
                        <CardDescription>{scholarship.description}</CardDescription>
                      </div>
                      <Badge className="bg-gray-900 text-white">{scholarship.amount}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-gray-700">Eligibility</h4>
                        <ul className="list-disc pl-5 text-sm space-y-1 text-gray-600">
                          {scholarship.eligibility.map((criterion, i) => (
                            <li key={i}>{criterion}</li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="flex items-center text-gray-600 text-sm">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span>Application Deadline: {scholarship.deadline}</span>
                      </div>
                      
                      <Button variant="outline" size="sm" className="w-full text-gray-700 border-gray-300">
                        View Application Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">No scholarships found matching your search criteria</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="colleges">
          {filteredColleges.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredColleges.map(college => (
                <Card key={college.id} className="border border-gray-200 bg-white hover:shadow-md transition-shadow">
                  <CardHeader>
                    <CardTitle>{college.name}</CardTitle>
                    <CardDescription>{college.type} • {college.location}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <p className="text-gray-600">{college.description}</p>
                      
                      <div>
                        <h4 className="text-sm font-medium mb-1 text-gray-700">Top Majors</h4>
                        <div className="flex flex-wrap gap-1">
                          {college.topMajors.map((major, i) => (
                            <Badge key={i} variant="outline" className="bg-gray-50 text-gray-700">
                              {major}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center text-gray-600">
                          <Users className="h-4 w-4 mr-1" />
                          <span>Acceptance Rate: {college.acceptanceRate}</span>
                        </div>
                        
                        <Button variant="outline" size="sm" className="text-gray-700 border-gray-300">
                          View College Profile
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">No colleges found matching your search criteria</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
} 