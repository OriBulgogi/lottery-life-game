import { AnimatePresence, motion } from "framer-motion";
import type { FeedPost } from "../engine/types";

// 커뮤니티(복권 갤러리) 피드. 내 인생에 대한 반응과 뻘글이 올라온다.

export function CommunityFeed({ posts, limit }: { posts: FeedPost[]; limit?: number }) {
  const items = posts.slice(0, limit ?? posts.length);
  if (items.length === 0) return <p className="feed-empty">아직 조용하다… 폭풍 전야다.</p>;
  return (
    <ol className="feed">
      <AnimatePresence initial={false}>
        {items.map((p) => (
          <motion.li key={p.id} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="post-meta">
              <span className="board">{p.board}</span>
              <span>{p.nick}</span>
              <span>· {p.age}세 때</span>
              <span className="likes">👍 {p.likes}</span>
            </div>
            <div className="post-title">{p.title}</div>
            {p.comments.length > 0 && (
              <ul className="comments">
                {p.comments.map((c, i) => (
                  <li key={i}>↳ {c}</li>
                ))}
              </ul>
            )}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
