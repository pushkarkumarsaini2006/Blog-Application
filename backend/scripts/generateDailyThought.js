require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const BlogPost = require("../models/BlogPost");
const User = require("../models/User");
const { getContentModerationResult } = require("../utils/contentModeration");
const { syncPostTypeMirrors } = require("../utils/postTypeMirrorSync");

const timezone = process.env.DAILY_THOUGHT_TIMEZONE || "Asia/Kolkata";
const topic = process.env.DAILY_THOUGHT_TOPIC || "Software engineering and technology";

const getDateKey = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const parseGeneratedThought = (value) => {
  const cleaned = value
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  const thought = JSON.parse(cleaned);

  if (
    !thought ||
    typeof thought.title !== "string" ||
    typeof thought.content !== "string"
  ) {
    throw new Error("Gemini returned an invalid daily thought");
  }

  const title = thought.title.trim();
  const content = thought.content.trim();
  if (!title || !content || title.length > 120 || content.length > 1200) {
    throw new Error("Gemini returned a daily thought outside the allowed length");
  }

  return { title, content };
};

const generateThought = async (recentTitles) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
  const response = await ai.models.generateContent({
    model,
    contents: `Write one original, concise daily thought about ${topic}.
Keep it specific, useful, and reflective rather than a generic motivational quote.
Do not include links, hashtags, markdown headings, or claims that require current facts.
Avoid repeating these recent titles: ${JSON.stringify(recentTitles)}.
Return only valid JSON with this shape: {"title":"short title","content":"one short paragraph"}.`,
  });
  const text = response?.text?.trim?.();
  if (!text) {
    throw new Error("Gemini returned an empty daily thought");
  }

  return parseGeneratedThought(text);
};

const run = async () => {
  await connectDB();

  try {
    const dateKey = getDateKey(new Date(), timezone);
    const slug = `daily-thought-${dateKey}`;
    const existingPost = await BlogPost.findOne({ slug });

    if (existingPost) {
      await syncPostTypeMirrors(existingPost);
      console.log(`Daily thought already exists for ${dateKey}; skipping generation.`);
      return;
    }

    const author = await User.findOne({ role: "admin" })
      .sort({ createdAt: 1, _id: 1 })
      .select("_id")
      .lean();
    if (!author) {
      throw new Error("Cannot publish daily thought because no admin user exists");
    }

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const recentPosts = await BlogPost.find({
      postType: "thought",
      generatedByAI: true,
      createdAt: { $gte: cutoff },
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("title -_id")
      .lean();
    const recentTitles = recentPosts.map((post) => post.title);

    const { title, content } = await generateThought(recentTitles);
    const moderation = getContentModerationResult(`${title} ${content}`);
    if (!moderation.allowed) {
      throw new Error(`Generated thought did not pass moderation: ${moderation.issues.join(" ")}`);
    }

    const post = await BlogPost.create({
      title,
      slug,
      postType: "thought",
      content,
      tags: ["daily-thought", "software-engineering"],
      author: author._id,
      isDraft: false,
      generatedByAI: true,
    });

    await syncPostTypeMirrors(post);
    console.log(`Published daily thought for ${dateKey}: ${post.title}`);
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  run().catch((error) => {
    console.error("Daily thought generation failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { getDateKey, parseGeneratedThought };
