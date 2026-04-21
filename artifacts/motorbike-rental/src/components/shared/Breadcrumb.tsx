import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="breadcrumb" className={cn("flex items-center gap-1 text-sm text-muted-foreground flex-wrap", className)}>
      <Link href="/" className="flex items-center gap-1 hover:text-foreground transition-colors">
        <Home className="w-3.5 h-3.5" />
        <span className="sr-only">Trang chủ</span>
      </Link>
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1">
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 flex-shrink-0" />
            {item.href && !isLast ? (
              <Link href={item.href} className="hover:text-foreground transition-colors truncate max-w-[160px]">
                {item.label}
              </Link>
            ) : (
              <span className={cn("truncate max-w-[200px]", isLast ? "text-foreground font-medium" : "")}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
