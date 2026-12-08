import React, { useEffect, useState } from "react";
import { LuArrowUpRight, LuNewspaper } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../utils/axiosInstance";
import { API_PATHS } from "../../../utils/apiPaths";

const fetchNewsPosts = () =>
  axiosInstance.get(API_PATHS.POSTS.GET_ALL, {
    params: {
      status: "published",
      postType: "news",
      page: 1,
    },
  });

const TrendingPostsSection = () => {
  const navigate = useNavigate();
  const [newsPosts, setNewsPosts] = useState([]);

  useEffect(() => {
    let active = true;
    fetchNewsPosts()
      .then(({ data }) => {
        if (active) setNewsPosts(data?.posts?.slice(0, 3) || []);
      })
      .catch((error) => console.error("Error loading news posts:", error));

    return () => {
      active = false;
    };
  }, []);

  return (
    <aside id="latest-news" className="surface-card scroll-mt-24 p-5 md:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="hero-eyebrow">Daily briefing</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            Latest technology news
          </h2>
        </div>
        <span className="rounded-full bg-sky-50 p-2.5 text-sky-700">
          <LuNewspaper aria-hidden="true" />
        </span>
      </div>

      <div className="space-y-5">
        {newsPosts.map((post, index) => (
          <article key={post._id} className="border-t border-gray-100 pt-4 first:border-0 first:pt-0">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              <span>0{index + 1}</span>
              <span aria-hidden="true">·</span>
              <span>{post.sourceName || "Technology"}</span>
            </div>
            <button
              className="text-left text-sm font-semibold leading-6 text-slate-900 transition-colors hover:text-sky-700"
              onClick={() => navigate(`/${post.slug}`)}
            >
              {post.title}
            </button>
            {post.sourceUrl && (
              <a
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-sky-700"
                href={post.sourceUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
              >
                Read source <LuArrowUpRight aria-hidden="true" />
              </a>
            )}
          </article>
        ))}
        {newsPosts.length === 0 && (
          <p className="border-t border-gray-100 pt-4 text-sm leading-6 text-slate-500">
            Fresh, source-linked technology stories will appear here.
          </p>
        )}
      </div>
    </aside>
  );
};

export default TrendingPostsSection;
