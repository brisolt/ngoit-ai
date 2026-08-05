import React, { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  description: string;
  color: string;
  bgLight: string;
  actions?: ReactNode;
  hasPlus?: boolean;
}

const FeatureCard = ({ 
  icon: Icon, 
  description, 
  color,
  bgLight,
  actions,
  hasPlus = false
}: FeatureCardProps) => {
  return (
    <Card className={`overflow-hidden bg-white border-none shadow-md hover:shadow-lg transition-all duration-300`}>
      <CardContent className="p-0">
        <div className={`w-full py-3 px-4 bg-${bgLight}`}>
          <div className="flex items-center">
            <Icon className={`h-7 w-7 text-${color}`} />
            {hasPlus && (
              <div className="ml-auto">
                <div className="h-7 w-7 flex items-center justify-center">
                  <span className="text-lg font-medium">+</span>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="p-4">
          <p className="text-gray-700 text-sm mb-3">{description}</p>
          {actions && <div className="mt-auto">{actions}</div>}
        </div>
      </CardContent>
    </Card>
  );
};

export default FeatureCard; 