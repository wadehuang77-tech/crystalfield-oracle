ALTER TABLE blog_posts ADD COLUMN category TEXT NOT NULL DEFAULT '一般';
ALTER TABLE blog_posts ADD COLUMN cover_image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN youtube_url TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN seo_title TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN seo_description TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_blog_posts_category_status
  ON blog_posts(category, status, published_at DESC, updated_at DESC);
