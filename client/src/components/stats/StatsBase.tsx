import { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StatsBaseProps {
  title: string;
  description?: string;
  children: ReactNode;
  showColorFilters?: boolean;
  showResultFilters?: boolean;
  className?: string;
}

export default function StatsBase({
  title,
  description,
  children,
  className = "",
}: StatsBaseProps) {

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
}
