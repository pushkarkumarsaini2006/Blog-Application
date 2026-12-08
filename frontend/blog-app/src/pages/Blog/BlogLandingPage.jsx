import React, { useEffect, useState } from "react";
import BlogLayout from "../../components/layouts/BlogLayout/BlogLayout";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import moment from "moment";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LuGalleryVerticalEnd,
  LuLoaderCircle,
} from "react-icons/lu";
import FeaturedBlogPost from "./components/FeaturedBlogPost";
import BlogPostSummaryCard from "./components/BlogPostSummaryCard";
import TrendingPostsSection from "./components/TrendingPostsSection";
import useApiCall from "../../hooks/useApiCall";

const BlogLandingPage = () => {
  const navigate = useNavigate();
  const { hash } = useLocation();

  const [thoughtPostList, setThoughtPostList] = useState([]);
  const [thoughtPage, setThoughtPage] = useState(1);
  const [thoughtTotalPages, setThoughtTotalPages] = useState(null);
  const [isThoughtLoading, setIsThoughtLoading] = useState(false);
  const [showMoreThoughts, setShowMoreThoughts] = useState(false);
  const [blogPostList, setBlogPostList] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const hasMoreThoughtPages = thoughtPage < thoughtTotalPages;

  // Fetch paginated posts with improved error handling
  const fetchPosts = async (pageNumber = 1) => {
    const response = await axiosInstance.get(API_PATHS.POSTS.GET_ALL, {
      params: {
        status: "published",
        postType: "blog",
        page: pageNumber,
      },
    });
    return response.data;
  };

  const { execute: getAllPosts } = useApiCall(fetchPosts, {
    customMessage: "Failed to load blog posts. The backend might be starting up...",
    onRetry: () => getAllPosts(page)
  });

  const fetchThoughtPosts = async (pageNumber = 1) => {
    const response = await axiosInstance.get(API_PATHS.POSTS.GET_ALL, {
      params: {
        status: "published",
        postType: "thought",
        page: pageNumber,
      },
    });

    return response.data;
  };

  const { execute: getThoughtPosts } = useApiCall(fetchThoughtPosts, {
    customMessage: "Failed to load thoughts.",
    silent: true,
  });

  // Load posts with error handling
  const loadPosts = async (pageNumber = 1) => {
    try {
      setIsLoading(true);
      const { posts, totalPages } = await getAllPosts(pageNumber);

      setBlogPostList((prevPosts) =>
        pageNumber === 1 ? posts : [...prevPosts, ...posts]
      );

      setTotalPages(totalPages);
      setPage(pageNumber);
    } catch (error) {
      // Error is already handled by useApiCall
      console.error("Error loading posts:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load more posts
  const handleLoadMore = () => {
    if (page < totalPages) {
      loadPosts(page + 1);
    }
  };

  // Initial load
  useEffect(() => {
    loadPosts(1);
    loadThoughtPosts(1);
  }, []);

  useEffect(() => {
    if (!hash) return;

    const targetId = hash.slice(1);
    const frameId = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [hash]);

  const loadThoughtPosts = async (pageNumber = 1) => {
    try {
      setIsThoughtLoading(true);
      const { posts, totalPages } = await getThoughtPosts(pageNumber);

      setThoughtPostList((prevPosts) =>
        pageNumber === 1 ? posts : [...prevPosts, ...posts]
      );
      setThoughtTotalPages(totalPages);
      setThoughtPage(pageNumber);
    } catch (error) {
      console.error("Error loading thoughts:", error);
    } finally {
      setIsThoughtLoading(false);
    }
  };

  const handleLoadMoreThoughts = () => {
    if (!showMoreThoughts) {
      setShowMoreThoughts(true);
      return;
    }

    if (thoughtPage < thoughtTotalPages) {
      loadThoughtPosts(thoughtPage + 1);
    }
  };

  const handleShowLessThoughts = () => {
    setShowMoreThoughts(false);
  };

  const handleClick = (post) => {
    navigate(`/${post.slug}`);
  };
  return <BlogLayout>
    <section className="hero-panel mb-9 md:mb-12">
      <p className="hero-eyebrow">Ideas for people building what’s next</p>
      <h1 className="hero-title mt-4">
        Engineering insight. <span className="text-sky-700">Without the noise.</span>
      </h1>
      <p className="hero-copy mt-5">
        Practical perspectives on software, systems, and the technology shaping
        how we work.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href="#latest-articles"
          className="inline-flex items-center rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
        >
          Explore articles
        </a>
        <a
          href="#latest-news"
          className="briefing-link inline-flex items-center rounded-full border border-slate-300 bg-white/70 px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-sky-600 hover:text-sky-700"
        >
          Today’s technology briefing
        </a>
      </div>
    </section>

    <div className="grid grid-cols-12 gap-6 lg:gap-8">
          <section className="col-span-12 lg:col-span-9 lg:col-start-1 lg:row-start-1">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="hero-eyebrow">Short reads</p>
                <h2 className="section-heading mt-1">Daily thoughts</h2>
              </div>
              <span className="hidden text-sm text-slate-500 sm:block">Small ideas, worth a pause.</span>
            </div>
            {thoughtPostList.length > 0 && (
              <FeaturedBlogPost
                title={thoughtPostList[0].title}
                coverImageUrl={thoughtPostList[0].coverImageUrl}
                showImage={false}
                showAuthorInfo={false}
                description={thoughtPostList[0].content}
                tags={thoughtPostList[0].tags}
                updatedOn={
                  thoughtPostList[0].updatedAt
                    ? moment(thoughtPostList[0].updatedAt).format("Do MMM YYYY")
                    : "-"
                }
                authorName={thoughtPostList[0].author?.name || "Anonymous"}
                authProfileImg={thoughtPostList[0].author?.profileImageUrl || ""}
                onClick={() => handleClick(thoughtPostList[0])}
              />
            )}

            {showMoreThoughts && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                {thoughtPostList.length > 1 &&
                thoughtPostList.slice(1).map((item) => (
                  <BlogPostSummaryCard
                    key={item._id}
                    title={item.title}
                    coverImageUrl={item.coverImageUrl}
                    showImage={false}
                    showAuthorInfo={false}
                    description={item.content}
                    tags={item.tags}
                    updatedOn={
                      item.updatedAt ? moment(item.updatedAt).format("Do MMM YYYY") : "-"
                    }
                    authorName={item.author?.name || "Anonymous"}
                    authProfileImg={item.author?.profileImageUrl || ""}
                  />
                ))}
              </div>
            )}

            {(thoughtPostList.length > 1 || hasMoreThoughtPages) && (
              <div className="flex items-center justify-center gap-3 mt-5">
                {(!showMoreThoughts || hasMoreThoughtPages) && (
                  <button
                    className="flex items-center gap-3 text-sm text-white font-medium bg-sky-600 px-7 py-2.5 rounded-full text-nowrap hover:scale-105 transition-all cursor-pointer"
                    disabled={isThoughtLoading}
                    onClick={handleLoadMoreThoughts}
                  >
                    {isThoughtLoading ? (
                      <LuLoaderCircle className="animate-spin text-[15px]" />
                    ) : (
                      <LuGalleryVerticalEnd className="text-lg" />
                    )}
                    {isThoughtLoading
                      ? "Loading..."
                      : showMoreThoughts
                        ? "Show More Thoughts"
                        : "Show More"}
                  </button>
                )}

                {showMoreThoughts && (
                  <button
                    className="text-sm font-medium text-slate-700 border border-slate-300 px-6 py-2.5 rounded-full hover:bg-slate-50 transition-all cursor-pointer"
                    onClick={handleShowLessThoughts}
                  >
                    Show Less
                  </button>
                )}
              </div>
            )}
          </section>

        <div className="col-span-12 lg:col-span-3 lg:col-start-10 lg:row-start-1">
          <TrendingPostsSection />
        </div>

          <section id="latest-articles" className="col-span-12 mt-4 scroll-mt-24 lg:col-span-9 lg:col-start-1 lg:row-start-2 lg:mt-0">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="hero-eyebrow">From the community</p>
              <h2 className="section-heading mt-1">Latest articles</h2>
            </div>
            <span className="hidden text-sm text-slate-500 sm:block">Ideas, explained with care.</span>
          </div>
          {blogPostList.length > 0 && (
            <FeaturedBlogPost
              title={blogPostList[0].title}
              coverImageUrl={blogPostList[0].coverImageUrl}
              description={blogPostList[0].content}
              tags={blogPostList[0].tags}
              updatedOn={
                blogPostList[0].updatedAt
                  ? moment(blogPostList[0].updatedAt).format("Do MMM YYYY")
                  : "-"
              }
              authorName={blogPostList[0].author?.name || "Anonymous"}
              authProfileImg={blogPostList[0].author?.profileImageUrl || ""}
              onClick={() => handleClick(blogPostList[0])}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            {blogPostList.length > 0 &&
              blogPostList
                .slice(1)
                .map((item) => (
                  <BlogPostSummaryCard
                    key={item._id}
                    title={item.title}
                    coverImageUrl={item.coverImageUrl}
                    description={item.content}
                    tags={item.tags}
                    updatedOn={
                      item.updatedAt
                        ? moment(item.updatedAt).format("Do MMM YYYY")
                        : "-"
                    }
                    authorName={item.author?.name || "Anonymous"}
                    authProfileImg={item.author?.profileImageUrl || ""}
                    onClick={() => handleClick(item)}
                  />
                ))}
          </div>

          {page < totalPages && (
            <div className="flex items-center justify-center mt-5">
              <button
                className="flex items-center gap-3 text-sm text-white font-medium bg-black px-7 py-2.5 mt-6 rounded-full text-nowrap hover:scale-105 transition-all cursor-pointer"
                disabled={isLoading}
                onClick={handleLoadMore}
              >
                {isLoading ? (
                  <LuLoaderCircle className="animate-spin text-[15px]" />
                ) : (
                  <LuGalleryVerticalEnd className="text-lg" />
                )}{" "}
                {isLoading ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
          </section>
      </div>
  </BlogLayout>;
};

export default BlogLandingPage;
