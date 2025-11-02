import { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { FilterOptions } from "@/types/chess";

interface StatsBaseProps {
  title: string;
  description?: string;
  children: ReactNode;
  filters?: FilterOptions;
  onFiltersChange?: (filters: FilterOptions) => void;
  showColorFilters?: boolean;
  showResultFilters?: boolean;
  className?: string;
}

export default function StatsBase({
  title,
  description,
  children,
  filters,
  onFiltersChange,
  showColorFilters = false,
  showResultFilters = false,
  className = "",
}: StatsBaseProps) {
  const handleFilterChange = (key: keyof FilterOptions, value: boolean) => {
    if (filters && onFiltersChange) {
      onFiltersChange({ ...filters, [key]: value });
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          
          {(showColorFilters || showResultFilters) && filters && onFiltersChange && (
            <div className="flex gap-6">
              {showColorFilters && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs font-semibold text-muted-foreground">Color</Label>
                  <div className="flex gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-total"
                        checked={filters.showTotal}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showTotal', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-total" 
                        className="text-sm cursor-pointer"
                      >
                        Total
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-white"
                        checked={filters.showWhite}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showWhite', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-white" 
                        className="text-sm cursor-pointer"
                      >
                        Blancas
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-black"
                        checked={filters.showBlack}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showBlack', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-black" 
                        className="text-sm cursor-pointer"
                      >
                        Negras
                      </Label>
                    </div>
                  </div>
                </div>
              )}

              {showResultFilters && (
                <div className="flex flex-col gap-2">
                  <Label className="text-xs font-semibold text-muted-foreground">Resultado</Label>
                  <div className="flex gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-wins"
                        checked={filters.showWins}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showWins', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-wins" 
                        className="text-sm cursor-pointer"
                      >
                        Victorias
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-draws"
                        checked={filters.showDraws}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showDraws', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-draws" 
                        className="text-sm cursor-pointer"
                      >
                        Tablas
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="filter-losses"
                        checked={filters.showLosses}
                        onCheckedChange={(checked) => 
                          handleFilterChange('showLosses', checked as boolean)
                        }
                      />
                      <Label 
                        htmlFor="filter-losses" 
                        className="text-sm cursor-pointer"
                      >
                        Derrotas
                      </Label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
}
