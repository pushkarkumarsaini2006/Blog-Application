require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const BlogPost = require("../models/BlogPost");
const User = require("../models/User");
const { getDateKey } = require("./generateDailyThought");
const { getContentModerationResult } = require("../utils/contentModeration");
const { syncPostTypeMirrors } = require("../utils/postTypeMirrorSync");

const TIMEZONE = process.env.DAILY_THOUGHT_TIMEZONE || "Asia/Kolkata";
const NEWS_TOPIC = "software engineering and technology";
const MAX_SOURCE_AGE_HOURS = 48;
const DAILY_POST_COUNT = 3;

const cleanJsonResponse = (value) =>
  value
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

const normalizeUrl = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "").toLowerCase();
  } catch {
    return null;
  }
};

const getGroundedSources = (groundingChunks = []) =>
  groundingChunks
    .map((chunk) => chunk.web)
    .filter((web) => web?.uri && normalizeUrl(web.uri))
    .map((web) => ({
      uri: web.uri,
      normalizedUri: normalizeUrl(web.uri),
      sourceName: new URL(web.uri).hostname.replace(/^www\./, ""),
    }));

const parseGroundedNews = (
  responseText,
  groundingChunks,
  { now = new Date(), excludedUrls = [] } = {}
) => {
  const parsed = JSON.parse(cleanJsonResponse(responseText));
  const items = Array.isArray(parsed) ? parsed : parsed?.stories;
  if (!Array.isArray(items)) {
    throw new Error("Gemini did not return a news story list");
  }

  const sources = getGroundedSources(groundingChunks);
  const knownSources = new Map(
    sources.map((source) => [source.normalizedUri, source])
  );
  const excludedSourceSet = new Set(excludedUrls.map(normalizeUrl));
  const seenSources = new Set();
  const seenTitles = new Set();
  const freshAfter = now.getTime() - MAX_SOURCE_AGE_HOURS * 60 * 60 * 1000;

  const stories = items.map((item) => {
    if (
      !item ||
      typeof item.title !== "string" ||
      typeof item.summary !== "string" ||
      typeof item.sourceUrl !== "string" ||
      typeof item.publishedAt !== "string"
    ) {
      throw new Error("Gemini returned a news story with missing fields");
    }

    const title = item.title.trim();
    const summary = item.summary.trim();
    const sourceKey = normalizeUrl(item.sourceUrl);
    const source = sourceKey && knownSources.get(sourceKey);
    const publishedAt = new Date(item.publishedAt);
    const publishedTime = publishedAt.getTime();

    if (!title || title.length > 140 || !summary || summary.length > 1200) {
      throw new Error("Gemini returned a news story outside the allowed length");
    }
    if (!source) {
      throw new Error("News story source was not present in Gemini Search citations");
    }
    if (
      Number.isNaN(publishedTime) ||
      publishedTime < freshAfter ||
      publishedTime > now.getTime() + 5 * 60 * 1000
    ) {
      throw new Error("News story source is not verifiably recent");
    }
    if (excludedSourceSet.has(sourceKey) || seenSources.has(sourceKey)) {
      throw new Error("Gemini returned a duplicate news source");
    }
    if (seenTitles.has(title.toLowerCase())) {
      throw new Error("Gemini returned duplicate news headlines");
    }

    seenSources.add(sourceKey);
    seenTitles.add(title.toLowerCase());
    return {
      title,
      summary,
      sourceName: source.sourceName,
      sourceUrl: source.uri,
      sourcePublishedAt: publishedAt,
    };
  });

  if (stories.length < DAILY_POST_COUNT) {
    throw new Error(`Gemini returned fewer than ${DAILY_POST_COUNT} news stories`);
  }

  return stories.slice(0, DAILY_POST_COUNT);
};

const generateNewsStories = async (recentNews) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  const now = new Date();
  const dateKey = getDateKey(now, TIMEZONE);
  const cutoff = new Date(now.getTime() - MAX_SOURCE_AGE_HOURS * 60 * 60 * 1000);
  const response = await ai.models.generateContent({
    model,
    contents: `Use Google Search to find the three most significant, distinct news stories about ${NEWS_TOPIC} published between ${cutoff.toISOString()} and ${now.toISOString()}.
Return original, paraphrased headlines and concise original summaries; do not copy source headlines or article text.
Use only stories with a clearly stated publication date in that time window. Do not invent dates, sources, or URLs.
Each story must cite one exact source URL returned by Google Search. Exclude these previously published stories: ${JSON.stringify(recentNews)}.
Rank the three stories by significance and relevance to software engineering and technology.
Return only valid JSON in this shape:
{"stories":[{"title":"original headline","summary":"two or three sentence summary","sourceUrl":"exact cited URL","publishedAt":"source publication time in ISO 8601"}]}
Create exactly three stories for ${dateKey}.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const responseText = response?.text?.trim?.();
  if (!responseText) {
    throw new Error("Gemini returned no grounded news stories");
  }

  const groundingChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  return parseGroundedNews(responseText, groundingChunks, {
    now,
    excludedUrls: recentNews.map(({ sourceUrl }) => sourceUrl),
  });
};

const run = async () => {
  await connectDB();

  try {
    const dateKey = getDateKey(new Date(), TIMEZONE);
    const slugPrefix = `daily-news-${dateKey}-`;
    const existingPosts = await BlogPost.find({
      slug: { $regex: `^${slugPrefix}` },
      postType: "news",
    })
      .sort({ slug: 1 })
      .lean();

    for (const post of existingPosts) {
      await syncPostTypeMirrors(post);
    }
    if (existingPosts.length >= DAILY_POST_COUNT) {
      console.log(`Daily news already has three posts for ${dateKey}; skipping.`);
      return;
    }

    const author = await User.findOne({ role: "admin" })
      .sort({ createdAt: 1, _id: 1 })
      .select("_id")
      .lean();
    if (!author) {
      throw new Error("Cannot publish daily news because no admin user exists");
    }

    const recentNews = await BlogPost.find({
      postType: "news",
      generatedByAI: true,
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("title sourceUrl -_id")
      .lean();
    const stories = await generateNewsStories(
      recentNews.map(({ title, sourceUrl }) => ({ title, sourceUrl }))
    );
    const occupiedSlots = new Set(
      existingPosts
        .map((post) => Number(post.slug.slice(slugPrefix.length)))
        .filter((slot) => Number.isInteger(slot) && slot > 0 && slot <= DAILY_POST_COUNT)
    );
    const availableSlots = Array.from(
      { length: DAILY_POST_COUNT },
      (_, index) => index + 1
    ).filter((slot) => !occupiedSlots.has(slot));
    const existingSourceUrls = new Set(
      existingPosts.map((post) => normalizeUrl(post.sourceUrl)).filter(Boolean)
    );
    const newStories = stories
      .filter((story) => !existingSourceUrls.has(normalizeUrl(story.sourceUrl)))
      .slice(0, availableSlots.length);

    if (newStories.length !== availableSlots.length) {
      throw new Error("Gemini did not return enough new stories to complete today's news posts");
    }

    for (const [index, story] of newStories.entries()) {
      const moderation = getContentModerationResult(`${story.title} ${story.summary}`);
      if (!moderation.allowed) {
        throw new Error(`Generated news did not pass moderation: ${moderation.issues.join(" ")}`);
      }

      const slug = `${slugPrefix}${availableSlots[index]}`;
      const post = await BlogPost.create({
        title: story.title,
        slug,
        postType: "news",
        content: `${story.summary}\n\n[Read the original report from ${story.sourceName}](${story.sourceUrl})`,
        tags: ["technology-news", "software-engineering"],
        sourceName: story.sourceName,
        sourceUrl: story.sourceUrl,
        sourcePublishedAt: story.sourcePublishedAt,
        author: author._id,
        isDraft: false,
        generatedByAI: true,
      });

      await syncPostTypeMirrors(post);
      console.log(`Published daily news for ${dateKey}: ${post.title}`);
    }
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  run().catch((error) => {
    console.error("Daily news generation failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { getGroundedSources, normalizeUrl, parseGroundedNews };
