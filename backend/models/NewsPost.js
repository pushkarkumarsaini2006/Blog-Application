const mongoose = require("mongoose");

const NewsPostSchema = new mongoose.Schema(
  {
    sourcePostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BlogPost",
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    postType: {
      type: String,
      enum: ["news"],
      default: "news",
    },
    content: { type: String, required: true },
    coverImageUrl: { type: String, default: null },
    tags: [{ type: String }],
    sourceName: { type: String, default: null },
    sourceUrl: { type: String, default: null },
    sourcePublishedAt: { type: Date, default: null },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isDraft: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    generatedByAI: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("NewsPost", NewsPostSchema);
