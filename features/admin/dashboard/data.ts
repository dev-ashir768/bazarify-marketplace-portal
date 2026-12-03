export const overviewMetrics = [
  {
    label: "GMV Today",
    value: "₨2.4M",
    change: "+18.6%",
    tone: "up" as const,
  },
  {
    label: "Live Orders",
    value: "1,284",
    change: "+9.2%",
    tone: "up" as const,
  },
  {
    label: "Active Vendors",
    value: "186",
    change: "-2.1%",
    tone: "down" as const,
  },
  {
    label: "Avg. Order Value",
    value: "₨3,840",
    change: "+4.8%",
    tone: "up" as const,
  },
];

export const gmvPerformance = [
  { day: "Mon", gmv: 1.2 },
  { day: "Tue", gmv: 1.8 },
  { day: "Wed", gmv: 1.5 },
  { day: "Thu", gmv: 2.4 },
  { day: "Fri", gmv: 2.1 },
  { day: "Sat", gmv: 2.9 },
  { day: "Sun", gmv: 2.6 },
];

export const liveSession = {
  title: "Nike Air Max Drop",
  vendor: "Urban Kicks",
  viewers: "12.4k",
  orders: "384",
  gmv: "₨920k",
};

export const topVendors = [
  {
    name: "Urban Kicks",
    category: "Fashion",
    rating: 4.9,
    revenue: "₨820k",
    initials: "UK",
  },
  {
    name: "Glow Beauty",
    category: "Beauty",
    rating: 4.8,
    revenue: "₨640k",
    initials: "GB",
  },
  {
    name: "TechNest",
    category: "Electronics",
    rating: 4.7,
    revenue: "₨510k",
    initials: "TN",
  },
  {
    name: "HomeNest",
    category: "Home",
    rating: 4.6,
    revenue: "₨430k",
    initials: "HN",
  },
];

export const conversionRates = [
  {
    label: "Add to Cart Rate",
    value: 72,
    indicatorClass:
      "[&_[data-slot=progress-indicator]]:bg-gradient-to-r [&_[data-slot=progress-indicator]]:from-sky-400 [&_[data-slot=progress-indicator]]:to-cyan-400",
  },
  {
    label: "Checkout Completion",
    value: 58,
    indicatorClass:
      "[&_[data-slot=progress-indicator]]:bg-gradient-to-r [&_[data-slot=progress-indicator]]:from-brand [&_[data-slot=progress-indicator]]:to-brand-accent",
  },
  {
    label: "Live-to-Order",
    value: 41,
    indicatorClass:
      "[&_[data-slot=progress-indicator]]:bg-gradient-to-r [&_[data-slot=progress-indicator]]:from-amber-400 [&_[data-slot=progress-indicator]]:to-emerald-400",
  },
];
