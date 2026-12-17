import {
  Activity,
  BarChart3,
  Box,
  Brain,
  Circle,
  Database,
  FolderTree,
  GitMerge,
  Image,
  Images,
  Key,
  LayoutDashboard,
  ListOrdered,
  Megaphone,
  Menu,
  Package,
  Plug,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  TrendingUp,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

/** Known portal menu icons only — avoids `lucide-react/dynamic` (pulls the whole icon set). */
const ICONS: Record<string, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  package: Package,
  box: Box,
  "folder-tree": FolderTree,
  tag: Tag,
  store: Store,
  "git-merge": GitMerge,
  image: Image,
  images: Images,
  "shopping-cart": ShoppingCart,
  "users-round": UsersRound,
  plug: Plug,
  "refresh-cw": RefreshCw,
  star: Star,
  "trending-up": TrendingUp,
  sliders: SlidersHorizontal,
  brain: Brain,
  sparkles: Sparkles,
  megaphone: Megaphone,
  "list-ordered": ListOrdered,
  "bar-chart": BarChart3,
  shield: Shield,
  users: Users,
  key: Key,
  menu: Menu,
  "scroll-text": ScrollText,
  settings: Settings,
  database: Database,
  activity: Activity,
};

export function MenuIcon({
  name,
  className,
  fallback = true,
}: {
  name?: string | null;
  className?: string;
  /** When false, unknown names render nothing (e.g. icon preview). */
  fallback?: boolean;
}) {
  const Icon = (name && ICONS[name]) || (fallback ? Circle : null);
  if (!Icon) return null;
  return <Icon className={className} aria-hidden />;
}
