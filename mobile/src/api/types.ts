// Shapes returned by the backend (see docs/api.md, section 2)
export type User = {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
};

export type Category = 'EAT' | 'VISIT' | 'STAY';

export type Province = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  cover_image: string | null;
  place_count: number;
  is_visited?: boolean; // only present when a token is sent
};

// GET /api/provinces/:code
export type ProvinceDetail = Province & {
  content_url: string; // "/provinces/VNHN.html" — static article, shown on M4 (utils/provinceArticle.ts)
  is_visited: boolean;
  category_counts: Record<Category, number>;
};

// Used in lists (GET /api/places)
export type PlaceCardData = {
  id: number;
  name: string;
  category: Category;
  address: string;
  cover_image: string | null;
  province: { code: string; name: string };
  avg_rating: number | null; // null = no reviews yet
  review_count: number;
};

export type Review = {
  id: number;
  rating: number;
  content: string | null;
  created_at: string;
  updated_at: string | null; // not null = edited
  user: { id: number; name: string };
};

// GET /api/places/:id
export type PlaceDetail = PlaceCardData & {
  description: string | null;
  created_at: string;
  my_review: Review | null; // my own review, or null
};

export type ListResponse<T> = { items: T[]; total: number };

// GET /api/places/:id/reviews
export type ReviewList = ListResponse<Review> & {
  avg_rating: number | null;
  rating_counts: Record<string, number>; // keys "1".."5"
};

// GET /api/me/visited
export type VisitedResponse = { visited_count: number; total: number };

// PUT / DELETE /api/me/visited/:code
export type VisitToggleResponse = {
  code: string;
  is_visited: boolean;
  visited_count: number;
  total: number;
};
