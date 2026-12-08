import React, { useContext, useEffect, useState } from "react";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { UserContext } from "../../context/userContext";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import moment from "moment";
import {
  LuChartLine,
  LuCheckCheck,
  LuGalleryVerticalEnd,
  LuHeart,
  LuPlus,
} from "react-icons/lu";
import DashboardSummaryCard from "../../components/Cards/DashboardSummaryCard";
import TagInsights from "../../components/Cards/TagInsights";
import TopPostCard from "../../components/Cards/TopPostCard";
import RecentCommentsList from "../../components/Cards/RecentCommentsList";
import { useGreeting } from "../../utils/helper";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user } = useContext(UserContext);
  const greeting = useGreeting();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [maxViews, setMaxViews] = useState(0);

  const getDashboardData = async () => {
    try {
      const response = await axiosInstance.get(
        API_PATHS.DASHBOARD.GET_DASHBOARD_DATA
      );
      if (response.data) {
        setDashboardData(response.data);

        const topPosts = response.data?.topPosts || [];
        const totalViews = Math.max(...topPosts.map((p) => p.views), 1);
        setMaxViews(totalViews);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  useEffect(() => {
    getDashboardData();

    return () => {};
  }, []);
  return (
    <DashboardLayout activeMenu="Dashboard">
      {dashboardData && (
        <div className="mx-auto max-w-[1400px] space-y-6 py-7">
          <header className="hero-panel flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="hero-eyebrow">Editorial workspace</p>
              <h1 className="hero-title mt-3 text-4xl md:text-5xl">
                {greeting}, {user.name}
              </h1>
              <p className="mt-3 text-sm font-medium text-slate-500">
                {moment().format("dddd, MMMM Do YYYY")}
              </p>
            </div>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
              onClick={() => navigate("/admin/create")}
            >
              <LuPlus aria-hidden="true" /> Write a blog post
            </button>
          </header>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <DashboardSummaryCard
                icon={<LuGalleryVerticalEnd />}
                label="Total Posts"
                value={dashboardData?.stats?.totalPosts || 0}
                bgColor="bg-sky-100/60"
                color="text-sky-500"
              />

              <DashboardSummaryCard
                icon={<LuCheckCheck />}
                label="Published"
                value={dashboardData?.stats?.published || 0}
                bgColor="bg-sky-100/60"
                color="text-sky-500"
              />

              <DashboardSummaryCard
                icon={<LuChartLine />}
                label="Total Views"
                value={dashboardData?.stats?.totalViews || 0}
                bgColor="bg-sky-100/60"
                color="text-sky-500"
              />

              <DashboardSummaryCard
                icon={<LuHeart />}
                label="Total Likes"
                value={dashboardData?.stats?.totalLikes || 0}
                bgColor="bg-sky-100/60"
                color="text-sky-500"
              />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="surface-card p-6 xl:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="hero-eyebrow">Audience interests</p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">Tag insights</h2>
                </div>
              </div>

              <TagInsights tagUsage={dashboardData?.tagUsage || []} />
            </section>

            <section className="surface-card p-6 xl:col-span-5">
              <div className="mb-3">
                <p className="hero-eyebrow">Reader engagement</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Top posts</h2>
              </div>

               {dashboardData?.topPosts?.slice(0,3)?.map((post) => (
                <TopPostCard
                  key={post._id}
                  title={post.title}
                  coverImageUrl={post.coverImageUrl}
                  views={post.views}
                  likes={post.likes}
                  maxViews={maxViews}
                />
              ))}
            </section>

            <section className="surface-card p-6 xl:col-span-12">
              <div className="mb-4">
                <p className="hero-eyebrow">Community</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">Recent comments</h2>
              </div>

              <RecentCommentsList
                comments={dashboardData.recentComments || []}
              />
            </section>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;
