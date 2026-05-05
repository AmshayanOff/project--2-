import { useState, useMemo } from "react";
import {
  Star, TrendingUp, Users, Target, Award, ChevronDown, Search, Filter, MoreVertical,
  ArrowUp, ArrowDown, Calendar, MessageSquare
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Rating {
  requestId: string;
  rating: number;
  review: string;
  mechanicName: string;
  driverName: string;
  service: string;
  createdAt: string;
  status: string;
}

interface RatingsStats {
  totalRatings: number;
  averageRating: number;
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  topMechanics: Array<{
    id: string;
    name: string;
    rating: number;
    totalRatings: number;
    specialization: string;
  }>;
  recentRatings: Array<{
    mechanicName: string;
    rating: number;
    review: string;
    date: string;
  }>;
}

interface AdminRatingsViewProps {
  ratings?: Rating[];
  stats?: RatingsStats;
  isLoading?: boolean;
}

const AdminRatingsView = ({ ratings = [], stats, isLoading = false }: AdminRatingsViewProps) => {
  const [sortBy, setSortBy] = useState<"rating" | "date">("rating");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter and sort ratings
  const filteredRatings = useMemo(() => {
    let filtered = [...ratings];

    // Apply rating filter
    if (filterRating !== "all") {
      const ratingValue = parseInt(filterRating);
      filtered = filtered.filter(r => r.rating === ratingValue);
    }

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(r =>
        r.mechanicName?.toLowerCase().includes(query) ||
        r.driverName?.toLowerCase().includes(query) ||
        r.review?.toLowerCase().includes(query) ||
        r.service?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      if (sortBy === "rating") {
        const diff = b.rating - a.rating;
        return sortOrder === "desc" ? diff : -diff;
      } else {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return sortOrder === "desc" ? diff : -diff;
      }
    });

    return filtered;
  }, [ratings, sortBy, sortOrder, filterRating, searchQuery]);

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-500";
    if (rating >= 3.5) return "text-blue-500";
    if (rating >= 2.5) return "text-yellow-500";
    return "text-red-500";
  };

  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      {stats && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Overall Rating */}
          <Card className="glass rounded-[2rem] border-l-4 border-l-primary neo-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase text-primary tracking-widest mb-2">Avg Rating</p>
                  <p className="text-3xl font-black text-foreground">{stats.averageRating}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stats.totalRatings} reviews</p>
                </div>
                <Star className="w-10 h-10 text-primary opacity-30" />
              </div>
            </CardContent>
          </Card>

          {/* 5 Star Count */}
          <Card className="glass rounded-[2rem] border-l-4 border-l-green-500 neo-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase text-green-500 tracking-widest mb-2">5 Stars</p>
                  <p className="text-3xl font-black text-foreground">{stats.ratingDistribution[5]}</p>
                  <p className="text-xs text-muted-foreground mt-1">{Math.round((stats.ratingDistribution[5] / stats.totalRatings) * 100) || 0}%</p>
                </div>
                <Award className="w-10 h-10 text-green-500 opacity-30" />
              </div>
            </CardContent>
          </Card>

          {/* 4 Star Count */}
          <Card className="glass rounded-[2rem] border-l-4 border-l-blue-500 neo-shadow">
            <CardContent className="pt-6">
              <div>
                <p className="text-[10px] font-black uppercase text-blue-500 tracking-widest mb-2">4 Stars</p>
                <p className="text-3xl font-black text-foreground">{stats.ratingDistribution[4]}</p>
              </div>
            </CardContent>
          </Card>

          {/* 3 Star Count */}
          <Card className="glass rounded-[2rem] border-l-4 border-l-yellow-500 neo-shadow">
            <CardContent className="pt-6">
              <div>
                <p className="text-[10px] font-black uppercase text-yellow-500 tracking-widest mb-2">3 Stars</p>
                <p className="text-3xl font-black text-foreground">{stats.ratingDistribution[3]}</p>
              </div>
            </CardContent>
          </Card>

          {/* Below 3 Stars */}
          <Card className="glass rounded-[2rem] border-l-4 border-l-red-500 neo-shadow">
            <CardContent className="pt-6">
              <div>
                <p className="text-[10px] font-black uppercase text-red-500 tracking-widest mb-2">Below 3★</p>
                <p className="text-3xl font-black text-foreground">{stats.ratingDistribution[2] + stats.ratingDistribution[1]}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Mechanics */}
      {stats?.topMechanics && (
        <Card className="glass rounded-[2.5rem] neo-shadow overflow-hidden">
          <CardHeader className="border-b border-white/10">
            <CardTitle className="font-display text-xl flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Top Rated Mechanics
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {stats.topMechanics.map((mechanic, idx) => (
                <div key={mechanic.id} className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-xl group hover:bg-white/10 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center font-black text-xs text-primary">
                    #{idx + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{mechanic.name}</p>
                    <p className="text-xs text-muted-foreground">{mechanic.specialization}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 mb-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${i < Math.floor(parseFloat(mechanic.rating)) ? 'fill-yellow-400 text-yellow-400' : 'text-white/20'}`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">{mechanic.totalRatings} ratings</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rating Distribution Chart */}
      {stats && (
        <Card className="glass rounded-[2.5rem] neo-shadow overflow-hidden">
          <CardHeader>
            <CardTitle className="font-display text-lg">Rating Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[5, 4, 3, 2, 1].map(star => {
                const count = stats.ratingDistribution[star as keyof typeof stats.ratingDistribution];
                const percentage = stats.totalRatings > 0 ? (count / stats.totalRatings) * 100 : 0;
                
                return (
                  <div key={star} className="flex items-center gap-4">
                    <div className="w-12 text-right flex items-center gap-1">
                      {[...Array(star)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                    <div className="flex-1 bg-white/5 rounded-full h-6 overflow-hidden border border-white/10">
                      <div
                        className="bg-gradient-to-r from-primary to-accent h-full transition-all duration-500 ease-out"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="w-16 text-right">
                      <p className="text-xs font-semibold text-foreground">{count} ({Math.round(percentage)}%)</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters & Search */}
      <Card className="glass rounded-[2rem] neo-shadow">
        <CardContent className="pt-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Mechanic, driver, service..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Filter by Rating</label>
              <Select value={filterRating} onValueChange={setFilterRating}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue placeholder="All ratings" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10">
                  <SelectItem value="all">All ratings</SelectItem>
                  <SelectItem value="5">5 Stars Only</SelectItem>
                  <SelectItem value="4">4 Stars & Up</SelectItem>
                  <SelectItem value="3">3 Stars & Up</SelectItem>
                  <SelectItem value="2">2 Stars & Up</SelectItem>
                  <SelectItem value="1">1 Star & Up</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Sort by</label>
              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as "rating" | "date")}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="Sort..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10">
                    <SelectItem value="rating">Rating</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
                  className="bg-white/5 border-white/10 hover:bg-white/10"
                >
                  {sortOrder === "desc" ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ratings Table */}
      <Card className="glass rounded-[2.5rem] overflow-hidden neo-shadow">
        <CardHeader className="border-b border-white/10">
          <CardTitle className="font-display text-lg">All Ratings ({filteredRatings.length})</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-left">
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Rating</th>
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Mechanic</th>
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Driver</th>
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Service</th>
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Review</th>
                <th className="p-4 font-black text-[10px] uppercase tracking-widest text-primary">Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredRatings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center font-semibold text-muted-foreground uppercase text-xs tracking-widest">
                    No ratings found
                  </td>
                </tr>
              ) : (
                filteredRatings.map((rating) => (
                  <tr key={rating.requestId} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group">
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < rating.rating ? 'fill-yellow-400 text-yellow-400' : 'text-white/20'}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="p-4 font-semibold text-foreground">{rating.mechanicName || "N/A"}</td>
                    <td className="p-4 text-muted-foreground">{rating.driverName || "N/A"}</td>
                    <td className="p-4 text-muted-foreground">{rating.service || "N/A"}</td>
                    <td className="p-4 max-w-xs">
                      <p className="text-xs text-muted-foreground truncate" title={rating.review}>{rating.review || "-"}</p>
                    </td>
                    <td className="p-4 text-muted-foreground text-xs">{new Date(rating.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminRatingsView;
